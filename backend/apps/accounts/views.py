from django.conf import settings
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    LoginSerializer,
    LogoutSerializer,
    ProfileUpdateSerializer,
    RefreshSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .services import (
    blacklist_refresh_token,
    login_user,
    refresh_access_token,
    register_user,
)


def get_refresh_token(request, serializer):
    refresh_token = serializer.validated_data.get("refresh") or request.COOKIES.get(
        "refresh"
    )
    if not refresh_token:
        raise ValidationError({"refresh": "A refresh token is required."})
    return refresh_token


class RegisterView(APIView):
    permission_classes = (AllowAny,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = register_user(
            username=serializer.validated_data["username"],
            first_name=serializer.validated_data.get("first_name", ""),
            last_name=serializer.validated_data.get("last_name", ""),
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
        )
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class MeView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_profile_data(self, request):
        profile, _ = (
            request.user.profile.__class__.objects.get_or_create(user=request.user)
            if hasattr(request.user, "profile")
            else (None, None)
        )
        if profile is None:
            from .models import UserProfile

            profile, _ = UserProfile.objects.get_or_create(user=request.user)

        from apps.bookings.models import Booking

        bookings = Booking.objects.filter(user=request.user)
        return {
            "id": request.user.id,
            "username": request.user.username,
            "first_name": request.user.first_name,
            "last_name": request.user.last_name,
            "email": request.user.email,
            "is_staff": request.user.is_staff,
            "preferred_city": profile.preferred_city,
            "role": "ADMIN" if request.user.is_staff else "USER",
            "booking_statistics": {
                "total": bookings.count(),
                "confirmed": bookings.filter(status="CONFIRMED").count(),
                "cancelled": bookings.filter(status="CANCELLED").count(),
            },
        }

    def get(self, request):
        return Response(self.get_profile_data(request), status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        for field in ("first_name", "last_name", "email"):
            if field in serializer.validated_data:
                setattr(request.user, field, serializer.validated_data[field])
        request.user.save(
            update_fields=[
                field
                for field in ("first_name", "last_name", "email")
                if field in serializer.validated_data
            ]
        )

        if "preferred_city" in serializer.validated_data:
            from .models import UserProfile

            profile, _ = UserProfile.objects.get_or_create(user=request.user)
            profile.preferred_city = serializer.validated_data["preferred_city"].strip()
            profile.save(update_fields=["preferred_city"])

        return Response(self.get_profile_data(request), status=status.HTTP_200_OK)


class LoginView(APIView):
    permission_classes = (AllowAny,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        tokens = login_user(**serializer.validated_data)
        user = tokens.pop("user")
        response = Response(
            {**tokens, "user": UserSerializer(user).data},
            status=status.HTTP_200_OK,
        )
        response.set_cookie(
            "refresh",
            tokens["refresh"],
            httponly=True,
            secure=not settings.DEBUG,
            samesite="Lax",
            max_age=7 * 24 * 60 * 60,
        )
        return response


class RefreshView(APIView):
    permission_classes = (AllowAny,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = RefreshSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        refresh_token = get_refresh_token(request, serializer)
        access = refresh_access_token(refresh_token=refresh_token)
        return Response({"access": access}, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = (IsAuthenticated,)
    throttle_scope = "auth"

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        refresh_token = serializer.validated_data.get("refresh") or request.COOKIES.get(
            "refresh"
        )

        if refresh_token:
            blacklist_refresh_token(refresh_token=refresh_token)

        response = Response(status=status.HTTP_205_RESET_CONTENT)
        response.delete_cookie("refresh", samesite="Lax")
        return response
