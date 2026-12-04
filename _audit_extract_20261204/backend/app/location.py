"""Location Intelligence utilities with honest provider status and exact geometry."""

import math
from pydantic import BaseModel, Field

from .config import settings
from .twin import LocationItem


class GeoProviderStatus(BaseModel):
    provider: str
    configured: bool
    note: str


class LocationComparisonItem(BaseModel):
    id: str
    name: str
    alternative_id: str | None = None
    has_coordinates: bool
    latitude: float | None = None
    longitude: float | None = None
    distance_from_reference_km: float | None = None
    notes: str = ""
    accessibility_note: str = ""


class LocationComparisonReport(BaseModel):
    provider_status: GeoProviderStatus
    total_locations: int
    geocoded_locations: int
    items: list[LocationComparisonItem] = Field(default_factory=list)
    missing_coordinates_names: list[str] = Field(default_factory=list)


def geo_provider_status() -> GeoProviderStatus:
    provider = settings.geo_provider.strip().lower() or "none"
    if provider == "none":
        return GeoProviderStatus(
            provider="none",
            configured=False,
            note="Interactive OpenStreetMap enabled. Distances are computed deterministically from supplied coordinates.",
        )
    return GeoProviderStatus(
        provider=provider,
        configured=True,
        note="Server geocoding provider configured.",
    )


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute great-circle distance in kilometers between two WGS84 coordinates."""
    radius_km = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    return round(2 * radius_km * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def analyze_locations(
    locations: list[LocationItem],
    reference_lat: float | None = None,
    reference_lon: float | None = None,
) -> LocationComparisonReport:
    """Analyze decision locations without ever fabricating coordinates or distances."""
    has_ref = reference_lat is not None and reference_lon is not None
    items: list[LocationComparisonItem] = []
    missing: list[str] = []
    geocoded = 0

    for loc in locations:
        has_coords = loc.latitude is not None and loc.longitude is not None
        dist: float | None = None
        if has_coords:
            geocoded += 1
            if has_ref:
                dist = haversine_km(reference_lat, reference_lon, loc.latitude, loc.longitude)
        else:
            missing.append(loc.name)

        items.append(
            LocationComparisonItem(
                id=loc.id,
                name=loc.name,
                alternative_id=loc.alternative_id,
                has_coordinates=has_coords,
                latitude=loc.latitude,
                longitude=loc.longitude,
                distance_from_reference_km=dist,
                notes=loc.notes,
                accessibility_note=loc.accessibility_note,
            )
        )

    return LocationComparisonReport(
        provider_status=geo_provider_status(),
        total_locations=len(locations),
        geocoded_locations=geocoded,
        items=items,
        missing_coordinates_names=missing,
    )
