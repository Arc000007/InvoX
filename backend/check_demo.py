"""Run separately from live modules: python check_demo.py [http://127.0.0.1:3210]."""
import re
import sys
import httpx


def check(client):
    def verify(method, path, status=200, **kwargs):
        response = client.request(method, "/api/"+path, **kwargs)
        if response.status_code != status:
            raise RuntimeError(f"{path}: expected {status}, got {response.status_code}")
        return response

    if verify("POST","seed/demo",json={}).json().get("message") != "Sample data already loaded":
        raise RuntimeError("Unexpected seed response")
    verify("GET","sarvam/status",401)
    for endpoint in ("seed/reset","auth/register","marketplace/lender/wallet/withdraw"):
        verify("POST",endpoint,404,json={})
    for name, page in [("vendor1","dashboard/vendor/1"),("vendor2","dashboard/vendor/2"),
                       ("vendor3","dashboard/vendor/3"),("admin","admin/overview"),
                       ("lender1","dashboard/lender/1")]:
        data=verify("POST","auth/login",json={"email":name+"@invox.demo","password":"Demo@1234"}).json()
        client.headers["Authorization"]="Bearer "+data["access_token"]
        verify("GET","auth/me")
        verify("POST","auth/refresh",json={"refresh_token":data["refresh_token"]})
        verify("GET",page)
        if name!="admin":
            verify("GET","admin/overview",403)
        else:
            assert verify("POST","sarvam/brief").json()["mock"]
        print(name,"OK")
    verify("GET","dashboard/vendor/1",403)
    verify("GET","marketplace/listings")
    verify("GET","marketplace/listings/4")
    verify("GET","marketplace/lenders")
    verify("GET","vendors")
    from pathlib import Path
    pdf=(Path(__file__).resolve().parents[1]/"docs"/"sample-invoice.pdf").read_bytes()
    sample=verify("POST","sarvam/document",files={"file":("sample.pdf",pdf,"application/pdf")}).json()
    assert sample["fields"]["invoice_number"]=="SAMPLE-42" and sample["mock"]
    for action in ("read","roman","listen"):
        assert verify("POST","sarvam/terms",json=dict(amount=100,rate=15,days=90,
                      language="mr-IN",action=action)).json()["offline"]
    for path in ("search","search?dictate=true"):
        assert verify("POST","sarvam/"+path,files={"file":("test.wav",b"sample","audio/wav")}).json()["mock"]
    assert verify("POST","sarvam/document",files={"file":("test.jpg",b"\xff\xd8sample","image/jpeg")}).json()["mock"]
    assert verify("POST","sarvam/explain",json=dict(listing=4,question="Explain the term")).json()["mock"]
    for path in ("studio","onboarding"):
        assert verify("POST","sarvam/"+path).json()["mock"]
    verify("GET","sarvam/orgs/test/workspaces/test/apps/test/url",403)
    usage=verify("GET","sarvam/status").json()
    assert not usage["live"] and usage["today"]==0 and not usage["agent"] and not usage["cowork"]
    print("Mock workflows, role restrictions and zero usage OK")


if __name__=="__main__":
    if len(sys.argv)==1:
        from fastapi.testclient import TestClient
        from demo import app
        with TestClient(app) as local:
            check(local)
    elif sys.argv[1] in ("http://127.0.0.1:3210", "http://127.0.0.1:3211"):
        with httpx.Client(base_url=sys.argv[1],timeout=20,trust_env=False) as preview:
            assets = set()
            for page in ("/","/tools","/login","/marketplace/4","/admin/dashboard","/vendor/1/dashboard","/lender/1/dashboard"):
                html=preview.get(page)
                assert "Hackathon preview" in html.text and html.status_code==200 and "checkout.razorpay.com" not in html.text
                assert "content-security-policy" in html.headers
                assets.update(re.findall(r'(?:src|href)="(/_next/static/[^"]+)"', html.text))
            for suffix, mime in ((".js", "javascript"), (".css", "text/css")):
                paths = [a for a in assets if a.split("?")[0].endswith(suffix)]
                assert paths, suffix
                for path in paths:
                    asset = preview.get(path)
                    assert asset.status_code == 200 and asset.content and mime in asset.headers["content-type"], path
                print(len(paths), suffix, "assets OK")
            check(preview)
    else:
        raise SystemExit("Only the local mock preview is supported.")
