import { submitReservationRequest } from '../services/booking';
import type {
  ReservationFormInput,
  ReservationPayload,
  ReservationValidationResult,
  ValidationErrors,
} from '../types/restaurant';

const fieldOrder = ['name', 'phone', 'email', 'date', 'time', 'guests'] as const;
const defaultMaxGuests = 12;

type RequiredField = (typeof fieldOrder)[number];
interface ReservationControls {
  name: HTMLInputElement;
  phone: HTMLInputElement;
  email: HTMLInputElement;
  date: HTMLInputElement;
  time: HTMLSelectElement;
  guests: HTMLInputElement;
  notes: HTMLTextAreaElement;
}

function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth[month - 1];
}

export function formatLocalToday(date: Date = new Date()): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateReservation(
  input: ReservationFormInput,
  allowedTimeSlots: readonly string[],
  todayLocal: string,
  maxGuests: number = defaultMaxGuests,
): ReservationValidationResult {
  const values: ReservationFormInput = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    date: input.date.trim(),
    time: input.time.trim(),
    guests: input.guests.trim(),
    notes: input.notes.trim(),
  };
  const errors: ValidationErrors = {};
  const requiredMessages: Record<RequiredField, string> = {
    name: 'Enter your name.',
    phone: 'Enter your phone number.',
    email: 'Enter your email address.',
    date: 'Choose a reservation date.',
    time: 'Choose a reservation time.',
    guests: 'Enter the number of guests.',
  };

  for (const field of fieldOrder) {
    if (!values[field]) {
      errors[field] = requiredMessages[field];
    }
  }

  if (values.phone) {
    const digitCount = values.phone.replace(/\D/g, '').length;
    if (!/^\+?[\d\s()-]+$/.test(values.phone) || digitCount < 7 || digitCount > 15) {
      errors.phone =
        'Enter a phone number with 7 to 15 digits, using only spaces, parentheses, hyphens or an optional leading +.';
    }
  }

  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Enter an email address in the format you@example.com.';
  }

  if (values.date) {
    if (!isValidCalendarDate(values.date)) {
      errors.date = 'Enter a valid calendar date in YYYY-MM-DD format.';
    } else if (values.date < todayLocal) {
      errors.date = 'Choose today or a future date for your reservation.';
    }
  }

  if (values.time && !allowedTimeSlots.includes(values.time)) {
    errors.time = 'Choose one of the reservation times offered in the list.';
  }

  if (values.guests) {
    const guests = Number(values.guests);
    if (
      !/^\d+$/.test(values.guests) ||
      !Number.isInteger(guests) ||
      guests < 1 ||
      guests > maxGuests
    ) {
      errors.guests = `Guests must be a whole number from 1 through ${maxGuests}.`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  const payload: ReservationPayload = {
    ...values,
    guests: Number(values.guests),
  };
  return { errors, payload };
}

export function initReservationForm(
  doc: Document = document,
  submitHook: typeof submitReservationRequest = submitReservationRequest,
  nowProvider: () => Date = () => new Date(),
): void {
  const form = doc.querySelector<HTMLFormElement>('#reservation-form');
  const status = doc.querySelector<HTMLElement>('#reservation-status');
  if (!form || !status) {
    throw new Error('Reservation form markup is incomplete.');
  }

  const controls: ReservationControls = {
    name: form.elements.namedItem('name') as HTMLInputElement,
    phone: form.elements.namedItem('phone') as HTMLInputElement,
    email: form.elements.namedItem('email') as HTMLInputElement,
    date: form.elements.namedItem('date') as HTMLInputElement,
    time: form.elements.namedItem('time') as HTMLSelectElement,
    guests: form.elements.namedItem('guests') as HTMLInputElement,
    notes: form.elements.namedItem('notes') as HTMLTextAreaElement,
  };

  for (const [field, control] of Object.entries(controls)) {
    if (!control) {
      throw new Error(`Reservation control is missing: ${field}.`);
    }
  }

  const allowedTimeSlots = [...controls.time.options]
    .map((option) => option.value)
    .filter((value) => value !== '');
  const parsedMaxGuests = Number(controls.guests.max);
  const maxGuests =
    Number.isInteger(parsedMaxGuests) && parsedMaxGuests >= 1 ? parsedMaxGuests : defaultMaxGuests;
  controls.date.min = formatLocalToday(nowProvider());

  const linkError = (field: keyof ReservationFormInput, show: boolean) => {
    const control = controls[field];
    const errorId = `${field}-error`;
    const descriptions = (control.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (show) {
      descriptions.push(errorId);
    }
    if (descriptions.length > 0) {
      control.setAttribute('aria-describedby', descriptions.join(' '));
    } else {
      control.removeAttribute('aria-describedby');
    }
  };

  const clearError = (field: keyof ReservationFormInput) => {
    const control = controls[field];
    const error = doc.querySelector<HTMLElement>(`#${field}-error`);
    control.setAttribute('aria-invalid', 'false');
    linkError(field, false);
    if (error) {
      error.hidden = true;
      error.textContent = '';
    }
  };

  const showError = (field: keyof ReservationFormInput, message: string) => {
    const control = controls[field];
    const error = doc.querySelector<HTMLElement>(`#${field}-error`);
    if (!error) {
      throw new Error(`Reservation error container is missing: ${field}.`);
    }
    control.setAttribute('aria-invalid', 'true');
    linkError(field, true);
    error.textContent = `Error: ${message}`;
    error.hidden = false;
  };

  const clearStatus = () => {
    status.textContent = '';
    status.classList.remove('success-banner', 'error-banner');
  };

  form.addEventListener('input', (event) => {
    const field = (event.target as HTMLElement).dataset.error?.replace('-error', '');
    if (field && field in controls) {
      clearError(field as keyof ReservationFormInput);
    }
    clearStatus();
  });

  form.addEventListener('change', (event) => {
    const field = (event.target as HTMLElement).dataset.error?.replace('-error', '');
    if (field && field in controls) {
      clearError(field as keyof ReservationFormInput);
    }
    clearStatus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearStatus();
    const input: ReservationFormInput = {
      name: controls.name.value,
      phone: controls.phone.value,
      email: controls.email.value,
      date: controls.date.value,
      time: controls.time.value,
      guests: controls.guests.value,
      notes: controls.notes.value,
    };
    const result = validateReservation(
      input,
      allowedTimeSlots,
      formatLocalToday(nowProvider()),
      maxGuests,
    );

    (Object.keys(controls) as (keyof ReservationFormInput)[]).forEach(clearError);

    if (!result.payload) {
      for (const field of fieldOrder) {
        const message = result.errors[field];
        if (message) {
          showError(field, message);
        }
      }
      const firstInvalidField = fieldOrder.find((field) => result.errors[field]);
      if (firstInvalidField) {
        controls[firstInvalidField].focus();
      }
      return;
    }

    let submissionAccepted = false;
    try {
      submissionAccepted = submitHook(result.payload).accepted;
    } catch {
      submissionAccepted = false;
    }

    if (!submissionAccepted) {
      status.classList.add('error-banner');
      status.textContent =
        'We could not prepare your reservation request. Please try again or call the restaurant.';
      return;
    }

    const { name, date, time, guests } = result.payload;
    const heading = doc.createElement('p');
    const headingText = doc.createElement('strong');
    headingText.textContent = `Request received, ${name}.`;
    heading.append(headingText);
    const details = doc.createElement('p');
    details.textContent = `Your request is for ${guests} ${guests === 1 ? 'guest' : 'guests'} on ${date} at ${time}. This is not a confirmed booking. We will contact you to confirm availability.`;
    status.classList.add('success-banner');
    status.append(heading, details);
  });
}
