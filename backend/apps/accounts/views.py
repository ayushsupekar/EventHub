from django.conf import settings
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    LoginSerializer,
    LogoutSerializer,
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
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
        )
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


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


class MeView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)
