from pydantic import BaseModel, Field
from typing import Optional


class AssetBase(BaseModel):
    asset_name: str = Field(..., min_length=2, max_length=100)
    category: str = Field(..., min_length=2, max_length=50)
    assigned_to: Optional[str] = "Unassigned"
    status: str = Field(
        default="Available",
        pattern="^(Available|Assigned|Maintenance|Retired)$"
    )
    purchase_cost: float = Field(..., gt=0)


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    asset_name: Optional[str] = Field(None, min_length=2, max_length=100)
    category: Optional[str] = Field(None, min_length=2, max_length=50)
    assigned_to: Optional[str] = None
    status: Optional[str] = Field(
        None,
        pattern="^(Available|Assigned|Maintenance|Retired)$"
    )
    purchase_cost: Optional[float] = Field(None, gt=0)


class AssetResponse(AssetBase):
    id: int

    class Config:
        from_attributes = True