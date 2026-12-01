import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import {FilterType, SortType} from './const.js';

dayjs.extend(utc);

const DATE_FORMAT = 'MMM DD';
const TIME_FORMAT = 'HH:mm';
const MINUTES_IN_HOUR = 60;
const HOURS_IN_DAY = 24;
const DATE_TIME_FORMAT = 'DD/MM/YY HH:mm';
const MACHINE_DATE_TIME_FORMAT = 'YYYY-MM-DDTHH:mm';
const DURATION_PART_LENGTH = 2;
const DURATION_PART_PAD_SYMBOL = '0';
const MAX_CITIES_IN_TITLE = 3;
const TRIP_DATE_FORMAT = 'D MMM';

function formatMachineDateTime(date) {
  return date ? dayjs.utc(date).format(MACHINE_DATE_TIME_FORMAT) : '';
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function humanizePointDate(date) {
  return date ? dayjs.utc(date).format(DATE_FORMAT) : '';
}

function humanizePointTime(date) {
  return date ? dayjs.utc(date).format(TIME_FORMAT) : '';
}

function humanizePointDateTime(date) {
  return date ? dayjs.utc(date).format(DATE_TIME_FORMAT) : '';
}

function convertUtcToPickerDate(date) {
  return date ? dayjs(dayjs.utc(date).format(MACHINE_DATE_TIME_FORMAT)).toDate() : null;
}

function convertPickerDateToUtc(date) {
  return date ? dayjs.utc(dayjs(date).format(MACHINE_DATE_TIME_FORMAT)).toDate() : null;
}

function formatDurationPart(value) {
  return String(value).padStart(DURATION_PART_LENGTH, DURATION_PART_PAD_SYMBOL);
}

function formatPointDuration(dateFrom, dateTo) {
  const durationInMinutes = dayjs(dateTo).diff(dateFrom, 'minute');
  const minutes = durationInMinutes % MINUTES_IN_HOUR;
  const totalHours = Math.floor(durationInMinutes / MINUTES_IN_HOUR);
  const days = Math.floor(totalHours / HOURS_IN_DAY);
  const hours = totalHours % HOURS_IN_DAY;
  if (days > 0) {
    return `${formatDurationPart(days)}D ${formatDurationPart(hours)}H ${formatDurationPart(minutes)}M`;
  }
  if (hours > 0) {
    return `${formatDurationPart(hours)}H ${formatDurationPart(minutes)}M`;
  }
  return `${formatDurationPart(minutes)}M`;
}

function isPointFuture(point) {
  return dayjs(point.dateFrom).isAfter(dayjs());
}

function isPointPast(point) {
  return dayjs(point.dateTo).isBefore(dayjs());
}

function isPointPresent(point) {
  return !dayjs(point.dateFrom).isAfter(dayjs()) && !dayjs(point.dateTo).isBefore(dayjs());
}

function sortPointsByDay(pointA, pointB) {
  return dayjs(pointA.dateFrom).diff(pointB.dateFrom);
}

function getPointDuration(point) {
  return dayjs(point.dateTo).diff(point.dateFrom);
}

function sortPointsByTime(pointA, pointB) {
  return getPointDuration(pointB) - getPointDuration(pointA);
}

function sortPointsByPrice(pointA, pointB) {
  return pointB.basePrice - pointA.basePrice;
}

const filter = {
  [FilterType.EVERYTHING]: (points) => points,
  [FilterType.FUTURE]: (points) => points.filter(isPointFuture),
  [FilterType.PRESENT]: (points) => points.filter(isPointPresent),
  [FilterType.PAST]: (points) => points.filter(isPointPast),
};

const sorting = {
  [SortType.DAY]: (points) => [...points].sort(sortPointsByDay),
  [SortType.TIME]: (points) => [...points].sort(sortPointsByTime),
  [SortType.PRICE]: (points) => [...points].sort(sortPointsByPrice),
};

function getTripTitle(points, destinations) {
  const cityNames = sorting[SortType.DAY](points).map((point) =>
    destinations.find((destination) => destination.id === point.destination)?.name ?? ''
  );

  if (cityNames.length > MAX_CITIES_IN_TITLE) {
    return `${cityNames[0]} — ... — ${cityNames[cityNames.length - 1]}`;
  }

  return cityNames.join(' — ');
}

function getTripDates(points) {
  const sortedPoints = sorting[SortType.DAY](points);
  const startDate = sortedPoints[0].dateFrom;
  const endDate = sortedPoints[sortedPoints.length - 1].dateTo;

  return `${dayjs.utc(startDate).format(TRIP_DATE_FORMAT)} — ${dayjs.utc(endDate).format(TRIP_DATE_FORMAT)}`;
}

function getPointCost(point, offers) {
  const typeOffers = offers.find((group) => group.type === point.type)?.offers ?? [];
  const selectedOffersCost = typeOffers
    .filter((offer) => point.offers.includes(offer.id))
    .reduce((sum, offer) => sum + offer.price, 0);

  return point.basePrice + selectedOffersCost;
}

function getTripCost(points, offers) {
  return points.reduce((sum, point) => sum + getPointCost(point, offers), 0);
}

export {formatMachineDateTime, capitalize, humanizePointDate, humanizePointTime, formatPointDuration, humanizePointDateTime, convertUtcToPickerDate, convertPickerDateToUtc, filter, sorting, getTripTitle, getTripDates, getTripCost};
