import type { Amenity, AmenityRequest } from '../types/Amenity'
import { apiRequest } from './apiClient'

const url = '/api/amenities'

/** Retrieves amenities from the API. */
export async function getAmenities(): Promise<Amenity[]> {
    const response = await apiRequest(url, 'Could not load facilities.')
    return response.json()
}

/** Creates an amenity. */
export async function createAmenity(request: AmenityRequest): Promise<Amenity> {
    const response = await apiRequest(url, 'Could not create facility.', {
        method: 'POST',
        body: JSON.stringify(request),
    })
    return response.json()
}

/** Updates the selected amenity. */
export async function updateAmenity(id: number, request: AmenityRequest): Promise<void> {
    await apiRequest(`${url}/${id}`, 'Could not update facility.', {
        method: 'PUT',
        body: JSON.stringify(request),
    })
}

/** Deletes the selected amenity. */
export async function deleteAmenity(id: number): Promise<void> {
    await apiRequest(`${url}/${id}`, 'Could not delete facility.', { method: 'DELETE' })
}
