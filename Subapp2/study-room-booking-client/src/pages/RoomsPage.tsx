import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { deleteRoom, getRooms } from "../api/roomsApi";
import { getAmenities } from "../api/amenitiesApi";
import { getBuildings } from "../api/buildingsApi";
import type { Room } from "../types/Room";
import { useAsyncData } from "../hooks/useAsyncData";
import { validateSeatFilter } from "../utils/filterValidation";
import ValidationMessage from "../components/ValidationMessage";
import { errorText } from "../utils/errorHandling";
import AmenityBadges from "../components/AmenityBadges";
import AmenitiesManager from "../components/admin/AmenitiesManager";
import "./RoomsPage.css";

const emptyRooms: Room[] = [];

/** Loads room data together with its selectable relationships. */
async function loadRoomData() {
  const [rooms, buildings, amenities] = await Promise.all([
    getRooms(),
    getBuildings(),
    getAmenities(),
  ]);
  return { rooms, buildings, amenities };
}

/** Admin page for room management, including building and amenity relationships. */
export default function RoomsPage() {
  const location = useLocation();
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [buildingId, setBuildingId] = useState(0);
  const [minCapacity, setMinCapacity] = useState("");
  const [amenityId, setAmenityId] = useState(0);
  const [visibleRoomCount, setVisibleRoomCount] = useState(9);
  const {
    data,
    loading,
    error: loadError,
    refresh,
  } = useAsyncData(loadRoomData, "Could not load room data.");
  const rooms = data?.rooms ?? emptyRooms;
  const buildings = data?.buildings ?? [];
  const amenities = data?.amenities ?? [];

  useEffect(() => {
    if (location.hash === "#amenities" && !loading && !loadError) {
      document.getElementById("amenities")?.scrollIntoView();
    }
  }, [location.hash, loading, loadError]);

  const capacityError = validateSeatFilter(minCapacity);
  const filteredRooms = useMemo(() => {
    if (capacityError) return [];
    const query = searchTerm.trim().toLowerCase();
    return rooms.filter((room) => {
      if (
        query &&
        !room.roomNumber.toLowerCase().includes(query) &&
        !room.building.toLowerCase().includes(query)
      )
        return false;
      if (buildingId > 0 && room.buildingId !== buildingId) return false;
      if (room.capacity < Number(minCapacity)) return false;
      if (
        amenityId > 0 &&
        !room.amenities.some((amenity) => amenity.id === amenityId)
      )
        return false;
      return true;
    });
  }, [rooms, searchTerm, buildingId, minCapacity, amenityId, capacityError]);
  const visibleRooms = filteredRooms.slice(0, visibleRoomCount);
  const hasFilters = Boolean(
    searchTerm.trim() || buildingId || minCapacity || amenityId,
  );

  function clearFilters() {
    setSearchTerm("");
    setBuildingId(0);
    setMinCapacity("");
    setAmenityId(0);
    setVisibleRoomCount(9);
  }

  /** Deletes a confirmed room and updates the list after the API succeeds. */
  async function handleDelete(id: number) {
    if (saving || loading || !data || !window.confirm("Delete this room?"))
      return;
    setSaving(true);
    setActionError("");
    try {
      await deleteRoom(id);
      refresh();
    } catch (error) {
      setActionError(errorText(error, "Could not delete room."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container py-4 py-md-5">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb small mb-3">
          <li className="breadcrumb-item">
            <Link to="/admin">Admin</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Rooms
          </li>
        </ol>
      </nav>
      <AmenitiesManager amenities={amenities} refresh={refresh} />

      <header className="d-flex flex-column flex-sm-row justify-content-between mt-3 align-items-sm-end gap-3 mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">Manage rooms</h1>
          <p className="text-secondary mb-0">
            Find a room, update its details, or manage facilities.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/room-overview" className="btn btn-outline-secondary">
            Public view
          </Link>
          <Link to="/rooms/new" className="btn btn-primary">
            Add room
          </Link>
        </div>
      </header>
      {typeof location.state?.message === "string" && (
        <div className="alert alert-success mb-4" role="status">
          {location.state.message}
        </div>
      )}
      {actionError && (
        <div className="error-message mb-4" role="alert">
          {actionError}
        </div>
      )}
      {loading ? (
        <p className="text-secondary">Loading rooms...</p>
      ) : loadError ? (
        <div className="error-message mb-4" role="alert">
          {loadError}{" "}
          <button
            type="button"
            className="btn btn-sm btn-light"
            onClick={refresh}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section
            className="card mb-4 admin-rooms-filter"
            role="search"
            aria-label="Room filters"
          >
            <div className="card-body p-3 p-md-4">
              <div className="row g-3 align-items-end">
                <div className="col-12 col-md-6 col-xl-4">
                  <label className="form-label" htmlFor="admin-room-search">
                    Search rooms
                  </label>
                  <input
                    id="admin-room-search"
                    type="search"
                    className="form-control"
                    maxLength={100}
                    placeholder="Room number or building"
                    value={searchTerm}
                    onChange={(event) => {
                      setSearchTerm(event.target.value);
                      setVisibleRoomCount(9);
                    }}
                  />
                </div>
                <div className="col-6 col-md-3 col-xl-2">
                  <label className="form-label" htmlFor="admin-room-building">
                    Building
                  </label>
                  <select
                    id="admin-room-building"
                    className="form-select"
                    value={buildingId}
                    onChange={(event) => {
                      setBuildingId(Number(event.target.value));
                      setVisibleRoomCount(9);
                    }}
                  >
                    <option value={0}>All buildings</option>
                    {buildings.map((building) => (
                      <option key={building.id} value={building.id}>
                        {building.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-3 col-xl-2">
                  <label className="form-label" htmlFor="admin-room-capacity">
                    Minimum seats
                  </label>
                  <input
                    id="admin-room-capacity"
                    type="number"
                    min={1}
                    max={100}
                    className="form-control"
                    value={minCapacity}
                    aria-invalid={!!capacityError}
                    aria-describedby="admin-capacity-error"
                    placeholder="Any"
                    onChange={(event) => {
                      setMinCapacity(event.target.value);
                      setVisibleRoomCount(9);
                    }}
                  />
                </div>
                <div className="col-6 col-md-6 col-xl-2">
                  <label className="form-label" htmlFor="admin-room-amenity">
                    Facility
                  </label>
                  <select
                    id="admin-room-amenity"
                    className="form-select"
                    value={amenityId}
                    onChange={(event) => {
                      setAmenityId(Number(event.target.value));
                      setVisibleRoomCount(9);
                    }}
                  >
                    <option value={0}>All facilities</option>
                    {amenities.map((amenity) => (
                      <option key={amenity.id} value={amenity.id}>
                        {amenity.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-6 col-xl-2">
                  {hasFilters && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary w-100"
                      onClick={clearFilters}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <ValidationMessage id="admin-capacity-error" message={capacityError} className="form-hint text-danger mt-2" />
            </div>
          </section>
          <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
            <h2 className="h5 fw-bold mb-0">Rooms</h2>
            {!capacityError && <span className="text-secondary small">
              {filteredRooms.length}{" "}
              {filteredRooms.length === 1 ? "room" : "rooms"} found
            </span>}
          </div>
          {capacityError ? (
            <p role="status">Correct the minimum seats filter to see matching rooms.</p>
          ) : rooms.length === 0 ? (
            <div className="card">
              <div className="card-body text-center py-5">
                <h2 className="h5 fw-bold">No study rooms available</h2>
                <p className="text-secondary-emphasis mb-0">
                  There are no rooms registered yet.
                </p>
              </div>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="card">
              <div className="card-body text-center py-5">
                <h2 className="h5 fw-bold">No matching rooms</h2>
                <p className="text-secondary mb-3">
                  Try a different search or clear the filters.
                </p>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="row g-3">
                {visibleRooms.map((room) => (
                  <div className="col-12 col-md-6 col-xl-4" key={room.id}>
                    <article className="card admin-room-card h-100">
                      <div className="card-body p-3 p-md-4">
                        <div className="admin-room-card-heading">
                          <div>
                            <span className="admin-room-card-label">
                              Study room
                            </span>
                            <h3 className="admin-room-number">
                              {room.roomNumber}
                            </h3>
                          </div>
                          <span className="admin-room-capacity">
                            <strong>{room.capacity}</strong>
                            <span>
                              {room.capacity === 1 ? "seat" : "seats"}
                            </span>
                          </span>
                        </div>
                        <div className="admin-room-card-section">
                          <span className="admin-room-card-label">
                            Building
                          </span>
                          <strong className="admin-room-building">
                            {room.building}
                          </strong>
                        </div>
                        <div className="admin-room-card-section">
                          <span className="admin-room-card-label">
                            Facilities
                          </span>
                          {room.amenities.length === 0 ? (
                            <span className="admin-room-empty">
                              No facilities assigned
                            </span>
                          ) : (
                            <AmenityBadges
                              amenities={room.amenities}
                              className="admin-room-amenities"
                            />
                          )}
                        </div>
                      </div>
                      <div className="card-footer admin-room-card-actions d-flex gap-2 px-3 px-md-4 pb-3 pb-md-4 pt-0">
                        <Link
                          to={`/rooms/${room.id}/edit`}
                          className="btn btn-outline-secondary flex-grow-1"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          disabled={saving}
                          onClick={() => handleDelete(room.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
              {filteredRooms.length > 9 && (
                <div className="text-center mt-4">
                  <p className="small text-secondary mb-2" aria-live="polite">
                    Showing {visibleRooms.length} of {filteredRooms.length}{" "}
                    rooms
                  </p>
                  {visibleRoomCount < filteredRooms.length && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() =>
                        setVisibleRoomCount((count) =>
                          Math.min(count + 9, filteredRooms.length),
                        )
                      }
                    >
                      Load 9 more rooms
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
