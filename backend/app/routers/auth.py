"""
Authentication, Profile, and User Settings Router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_reset_token,
    decode_token,
    get_current_user,
)
from app.models.models import User, UserProfile, UserSetting
from app.schemas.schemas import (
    RegisterRequest,
    LoginRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ProfileUpdateRequest,
    SettingsUpdateRequest,
)

router = APIRouter(tags=["Authentication & Profile"])


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="Invalid email address")

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    profile = UserProfile(user_id=user.id, headline="Aspiring Professional")
    settings = UserSetting(user_id=user.id)
    db.add(profile)
    db.add(settings)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "full_name": user.full_name},
    }


@router.post("/auth/demo-login")
def demo_login(db: Session = Depends(get_db)):
    """One-click auto-login into a default demo workspace without typing credentials."""
    demo_email = "demo@careerlens.ai"
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        user = User(
            email=demo_email,
            full_name="CareerLens User",
            hashed_password=hash_password("demo1234"),
        )
        db.add(user)
        db.flush()
        db.add(UserProfile(user_id=user.id, headline="Aspiring Professional"))
        db.add(UserSetting(user_id=user.id))
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "full_name": user.full_name},
    }


@router.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "full_name": user.full_name},
    }


@router.post("/auth/demo-login")
def demo_login(db: Session = Depends(get_db)):
    """One-click auto-login into a default demo workspace without typing credentials."""
    demo_email = "demo@careerlens.ai"
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        user = User(
            email=demo_email,
            full_name="CareerLens User",
            hashed_password=hash_password("demo1234"),
        )
        db.add(user)
        db.flush()
        db.add(UserProfile(user_id=user.id, headline="Aspiring Professional"))
        db.add(UserSetting(user_id=user.id))
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "full_name": user.full_name},
    }


@router.post("/auth/logout")
def logout(current_user: User = Depends(get_current_user)):
    # JWT is stateless; client clears token. Endpoint provided for API completeness.
    return {"message": "Logged out successfully"}


@router.post("/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return {"message": "If the email exists, a reset token has been generated."}

    reset_token = create_reset_token(user.id, user.email)
    return {
        "message": "Password reset token generated (for local dev, use this token in /auth/reset-password).",
        "reset_token": reset_token,
    }


@router.post("/auth/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    data = decode_token(payload.token, expected_type="reset")
    user = db.query(User).filter(User.id == int(data["sub"])).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password has been reset successfully"}


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    user_settings = db.query(UserSetting).filter(UserSetting.user_id == current_user.id).first()
    return {
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "full_name": current_user.full_name,
        },
        "profile": {
            "headline": profile.headline if profile else "",
            "phone": profile.phone if profile else "",
            "location": profile.location if profile else "",
            "avatar_url": profile.avatar_url if profile else "",
            "bio": profile.bio if profile else "",
            "education": profile.education if profile else [],
            "experience": profile.experience if profile else [],
            "skills": profile.skills if profile else [],
            "career_interests": profile.career_interests if profile else [],
        },
        "settings": {
            "theme": user_settings.theme if user_settings else "dark",
            "ai_consent": user_settings.ai_consent if user_settings else False,
            "external_llm_enabled": user_settings.external_llm_enabled if user_settings else False,
            "scoring_weights": user_settings.scoring_weights if user_settings else {},
        },
    }


@router.put("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()

    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    for field in ("headline", "phone", "location", "avatar_url", "bio", "education", "experience", "skills", "career_interests"):
        val = getattr(payload, field)
        if val is not None:
            setattr(profile, field, val)

    db.commit()
    return {"message": "Profile updated successfully"}


@router.put("/settings")
def update_settings(
    payload: SettingsUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_settings = db.query(UserSetting).filter(UserSetting.user_id == current_user.id).first()
    if not user_settings:
        user_settings = UserSetting(user_id=current_user.id)
        db.add(user_settings)

    for field in ("theme", "ai_consent", "external_llm_enabled", "scoring_weights"):
        val = getattr(payload, field)
        if val is not None:
            setattr(user_settings, field, val)

    db.commit()
    return {"message": "Settings updated successfully"}
