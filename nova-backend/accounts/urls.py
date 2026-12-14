from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    FavoritePromptViewSet,
    ProfileViewSet,
    UserViewSet,
    logout_view,
    register,
)

router = DefaultRouter()
router.register(r'profiles', ProfileViewSet, basename='profile')
router.register(r'users', UserViewSet, basename='user')
router.register(r'favorites', FavoritePromptViewSet, basename='favorite')

urlpatterns = [
    path('register/', register, name='register'),
    path('logout/', logout_view, name='logout'),
    path('', include(router.urls)),
]
