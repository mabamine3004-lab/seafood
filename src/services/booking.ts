import type { ReservationPayload } from '../types/restaurant';

export interface BookingSubmissionResult {
  accepted: boolean;
}

/**
 * BOOKING SERVICE INTEGRATION POINT.
 * Replace this function with the restaurant's booking API call. It is the only
 * integration point used by the validated reservation submission path.
 */
export function submitReservationRequest(
  payload: ReservationPayload,
): BookingSubmissionResult {
  // The static release intentionally prepares a local request without confirming a booking.
  void payload;
  return { accepted: true };
}
