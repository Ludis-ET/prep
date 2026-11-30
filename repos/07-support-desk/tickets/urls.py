from django.urls import path

from . import views

urlpatterns = [
    path("tickets/", views.TicketListCreateView.as_view(), name="ticket-list"),
    path("tickets/<int:pk>/", views.TicketDetailView.as_view(), name="ticket-detail"),
    path("tickets/<int:pk>/replies/", views.TicketDetailView.as_view(), name="ticket-replies"),
    path("tickets/<int:pk>/close/", views.CloseTicketView.as_view(), name="ticket-close"),
]
