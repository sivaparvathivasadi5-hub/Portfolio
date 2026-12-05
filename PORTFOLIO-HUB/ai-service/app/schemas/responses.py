from typing import Generic, TypeVar

from pydantic import BaseModel

DataT = TypeVar("DataT", bound=BaseModel)


class ApiResponse(BaseModel, Generic[DataT]):
    success: bool
    data: DataT | None
    error: str | None
