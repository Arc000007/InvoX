import os, secrets, unittest
from unittest.mock import patch
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from fastapi import HTTPException

class LoginTest(unittest.TestCase):
    def test_email_challenge(self):
        with patch.dict(os.environ,JWT_SECRET_KEY=secrets.token_hex(32)):
            from routes import auth
        from database import Base
        engine=create_engine("sqlite://")
        Base.metadata.create_all(engine)
        email=secrets.token_hex(5)+"@example.com"
        with Session(engine) as db, patch.object(auth.email_service,"send_otp_email",return_value=True) as send:
            user=auth.User(name="Local",email=email,role="vendor",password_hash=auth._hash_password("sample123"))
            db.add(user)
            db.commit()
            response=auth.login(auth.LoginRequest(email=email,password="sample123"),db)
            code=send.call_args.kwargs["otp"]
            self.assertNotIn("debug_otp",response)
            self.assertNotEqual(user.otp_code,code)
            with self.assertRaises(HTTPException):
                auth.verify_otp(auth.VerifyOTPRequest(email=email,otp="000000" if code!="000000" else "111111"),db)
            data=auth.VerifyOTPRequest(email=email,otp=code)
            self.assertTrue(auth.verify_otp(data,db).access_token)
            with self.assertRaises(HTTPException):
                auth.verify_otp(data,db)
