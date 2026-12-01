import AbstractStatefulView from '../framework/view/abstract-stateful-view.js';
import {humanizePointDateTime, capitalize, convertUtcToPickerDate, convertPickerDateToUtc} from '../utils.js';
import {PointType, BLANK_POINT, BLANK_DESTINATION, ROLLUP_BUTTON_CLASS} from '../const.js';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.min.css';
import he from 'he';
import dayjs from 'dayjs';

const DATEPICKER_OPTIONS = {
  dateFormat: 'd/m/y H:i',
  enableTime: true,
  'time_24hr': true,
};

const ButtonText = {
  SAVE: 'Save',
  SAVING: 'Saving...',
  DELETE: 'Delete',
  DELETING: 'Deleting...',
  CANCEL: 'Cancel'
};

function getResetButtonText(isNewPoint, isDeleting) {
  if (isNewPoint) {
    return ButtonText.CANCEL;
  }

  return isDeleting ? ButtonText.DELETING : ButtonText.DELETE;
}

function createOfferEditTemplate(offer, point, formId, isDisabled) {
  const isChecked = point.offers.includes(offer.id);
  const offerInputId = `event-offer-${formId}-${offer.id}`;
  return /* HTML */ `<div class="event__offer-selector">
            <input class="event__offer-checkbox  visually-hidden" id="${offerInputId}" type="checkbox" name="event-offer" ${isChecked ? 'checked' : ''} ${isDisabled ? 'disabled' : ''} value="${offer.id}">
            <label class="event__offer-label" for="${offerInputId}">
              <span class="event__offer-title">${he.encode(offer.title)}</span>
                &plus;&euro;&nbsp;
              <span class="event__offer-price">${offer.price}</span>
            </label>
          </div>`;
}

function createTypeTemplate(type, point, formId) {
  const isChecked = point.type === type;
  const typeInputId = `event-type-${type}-${formId}`;
  return /* HTML */ `<div class="event__type-item">
            <input id="${typeInputId}" class="event__type-input  visually-hidden" type="radio" name="event-type" value="${type}" ${isChecked ? 'checked' : ''}>
            <label class="event__type-label  event__type-label--${type}" for="${typeInputId}">${capitalize(type)}</label>
          </div>`;
}

function createTypeFieldTemplate(point, formId, isDisabled) {
  const typesTemplate = Object.values(PointType).map((type) => createTypeTemplate(type, point, formId)).join('');

  return /* HTML */ `<div class="event__type-wrapper">
    <label class="event__type  event__type-btn" for="event-type-toggle-${formId}">
      <span class="visually-hidden">Choose event type</span>
      <img class="event__type-icon" width="17" height="17" src="img/icons/${he.encode(point.type)}.png" alt="Event type icon">
    </label>
    <input class="event__type-toggle  visually-hidden" id="event-type-toggle-${formId}" type="checkbox" ${isDisabled ? 'disabled' : ''}>

    <div class="event__type-list">
      <fieldset class="event__type-group">
        <legend class="visually-hidden">Event type</legend>
        ${typesTemplate}
      </fieldset>
    </div>
  </div>`;
}

function createDestinationFieldTemplate(type, destination, destinations, formId, isDisabled) {
  const destinationsTemplate = destinations.map((city) => `<option value="${he.encode(city.name)}"></option>`).join('');

  return /* HTML */ `<div class="event__field-group  event__field-group--destination">
    <label class="event__label  event__type-output" for="event-destination-${formId}">
      ${he.encode(type)}
    </label>
    <input class="event__input  event__input--destination" id="event-destination-${formId}" type="text" name="event-destination" value="${he.encode(destination.name)}" list="destination-list-${formId}" required ${isDisabled ? 'disabled' : ''}>
    <datalist id="destination-list-${formId}">
      ${destinationsTemplate}
    </datalist>
  </div>`;
}

function createDatesFieldTemplate(dateFrom, dateTo, formId, isDisabled) {
  return /* HTML */ `<div class="event__field-group  event__field-group--time">
    <label class="visually-hidden" for="event-start-time-${formId}">From</label>
    <input class="event__input  event__input--time" id="event-start-time-${formId}" type="text" name="event-start-time" value="${humanizePointDateTime(dateFrom)}" ${isDisabled ? 'disabled' : ''}>
    &mdash;
    <label class="visually-hidden" for="event-end-time-${formId}">To</label>
    <input class="event__input  event__input--time" id="event-end-time-${formId}" type="text" name="event-end-time" value="${humanizePointDateTime(dateTo)}" ${isDisabled ? 'disabled' : ''}>
  </div>`;
}

function createPriceFieldTemplate(basePrice, formId, isDisabled) {
  return /* HTML */ `<div class="event__field-group  event__field-group--price">
    <label class="event__label" for="event-price-${formId}">
      <span class="visually-hidden">Price</span>
      &euro;
    </label>
    <input class="event__input  event__input--price" id="event-price-${formId}" type="text" name="event-price" value="${basePrice}" required pattern="[1-9][0-9]*" ${isDisabled ? 'disabled' : ''}>
  </div>`;
}

function createButtonsTemplate({isNewPoint, isDisabled, isSaving, isDeleting}) {
  const resetButtonText = getResetButtonText(isNewPoint, isDeleting);
  const rollupButtonTemplate = isNewPoint ? '' : /* HTML */ `<button class="${ROLLUP_BUTTON_CLASS}" type="button">
    <span class="visually-hidden">Open event</span>
  </button>`;

  return /* HTML */ `<button class="event__save-btn  btn  btn--blue" type="submit" ${isDisabled ? 'disabled' : ''}>${isSaving ? ButtonText.SAVING : ButtonText.SAVE}</button>
  <button class="event__reset-btn" type="reset">${resetButtonText}</button>
  ${rollupButtonTemplate}`;
}

function createOffersSectionTemplate(availableOffers, point, formId, isDisabled) {
  if (availableOffers.length === 0) {
    return '';
  }

  const offersTemplate = availableOffers.map((offer) => createOfferEditTemplate(offer, point, formId, isDisabled)).join('');

  return /* HTML */ `<section class="event__section  event__section--offers">
    <h3 class="event__section-title  event__section-title--offers">Offers</h3>

    <div class="event__available-offers">
      ${offersTemplate}
    </div>
  </section>`;
}

function createPhotosContainerTemplate(pictures) {
  if (pictures.length === 0) {
    return '';
  }

  const picturesTemplate = pictures.map((picture) => `<img class="event__photo" src="${he.encode(picture.src)}" alt="${he.encode(picture.description)}">`).join('');

  return /* HTML */ `<div class="event__photos-container">
    <div class="event__photos-tape">
      ${picturesTemplate}
    </div>
  </div>`;
}

function createDestinationSectionTemplate(destination) {
  if (destination.description.length === 0 && destination.pictures.length === 0) {
    return '';
  }

  return /* HTML */ `<section class="event__section  event__section--destination">
    <h3 class="event__section-title  event__section-title--destination">Destination</h3>
    <p class="event__destination-description">${he.encode(destination.description)}</p>
    ${createPhotosContainerTemplate(destination.pictures)}
  </section>`;
}

function createDetailsTemplate(offersSectionTemplate, destinationSectionTemplate) {
  if (!offersSectionTemplate && !destinationSectionTemplate) {
    return '';
  }

  return /* HTML */ `<section class="event__details">
    ${offersSectionTemplate}
    ${destinationSectionTemplate}
  </section>`;
}

function createPointEditTemplate({
  point,
  destinations,
  offers
}) {
  const destination = destinations.find((item) => item.id === point.destination) ?? BLANK_DESTINATION;
  const availableOffers = offers.find((item) => item.type === point.type)?.offers ?? [];
  const isNewPoint = point.id === null;
  const formId = isNewPoint ? 'new' : point.id;
  const {isDisabled, isSaving, isDeleting} = point;
  const offersSectionTemplate = createOffersSectionTemplate(availableOffers, point, formId, isDisabled);
  const destinationSectionTemplate = createDestinationSectionTemplate(destination);

  return /* HTML */ `<li class="trip-events__item">
    <form class="event event--edit" action="#" method="post">
      <header class="event__header">
        ${createTypeFieldTemplate(point, formId, isDisabled)}
        ${createDestinationFieldTemplate(point.type, destination, destinations, formId, isDisabled)}
        ${createDatesFieldTemplate(point.dateFrom, point.dateTo, formId, isDisabled)}
        ${createPriceFieldTemplate(point.basePrice, formId, isDisabled)}
        ${createButtonsTemplate({isNewPoint, isDisabled, isSaving, isDeleting})}
      </header>
      ${createDetailsTemplate(offersSectionTemplate, destinationSectionTemplate)}
    </form>
  </li>`;
}

class PointEditView extends AbstractStatefulView {
  #destinations = [];
  #offers = [];
  #handleFormSubmit = null;
  #handleDeleteClick = null;
  #handleRollupClick = null;
  #datepickerFrom = null;
  #datepickerTo = null;

  constructor({
    point = BLANK_POINT,
    destinations = [],
    offers = [],
    onFormSubmit,
    onDeleteClick,
    onRollupClick
  }) {
    super();
    this._setState(PointEditView.parsePointToState(point));
    this.#destinations = destinations;
    this.#offers = offers;
    this.#handleFormSubmit = onFormSubmit;
    this.#handleDeleteClick = onDeleteClick;
    this.#handleRollupClick = onRollupClick;
    this._restoreHandlers();
  }

  get template() {
    return createPointEditTemplate({
      point: this._state,
      destinations: this.#destinations,
      offers: this.#offers
    });
  }

  reset(point) {
    this.updateElement(
      PointEditView.parsePointToState(point)
    );
  }

  removeElement() {
    super.removeElement();

    if (this.#datepickerFrom) {
      this.#datepickerFrom.destroy();
      this.#datepickerFrom = null;
    }
    if (this.#datepickerTo) {
      this.#datepickerTo.destroy();
      this.#datepickerTo = null;
    }
  }

  _restoreHandlers() {
    this.#setDatepickers();
    this.element.querySelector('.event__type-group')
      .addEventListener('change', this.#typeChangeHandler);
    this.element.querySelector('.event__input--destination')
      .addEventListener('change', this.#destinationChangeHandler);
    this.element.querySelector('.event__input--price')
      .addEventListener('input', this.#priceInputHandler);
    this.element.querySelector('form')
      .addEventListener('submit', this.#formSubmitHandler);
    this.element.querySelector('.event__reset-btn')
      .addEventListener('click', this.#deleteClickHandler);

    const rollupButton = this.element.querySelector(`.${ROLLUP_BUTTON_CLASS}`);
    if (rollupButton) {
      rollupButton.addEventListener('click', this.#rollupClickHandler);
    }

    const offersElement = this.element.querySelector('.event__available-offers');
    if (offersElement) {
      offersElement.addEventListener('change', this.#offersChangeHandler);
    }
  }

  #setDatepickers() {
    this.#datepickerFrom = flatpickr(
      this.element.querySelector('[name="event-start-time"]'),
      {
        ...DATEPICKER_OPTIONS,
        defaultDate: convertUtcToPickerDate(this._state.dateFrom),
        onChange: this.#dateFromChangeHandler,
      }
    );
    this.#datepickerTo = flatpickr(
      this.element.querySelector('[name="event-end-time"]'),
      {
        ...DATEPICKER_OPTIONS,
        defaultDate: convertUtcToPickerDate(this._state.dateTo),
        minDate: convertUtcToPickerDate(this._state.dateFrom),
        onChange: this.#dateToChangeHandler,
      }
    );
  }

  #typeChangeHandler = (event) => {
    this.updateElement({
      type: event.target.value,
      offers: []
    });
  };

  #destinationChangeHandler = (event) => {
    const selectedDestination = this.#destinations.find((item) => item.name === event.target.value);

    if (!selectedDestination) {
      const currentDestination = this.#destinations.find((item) => item.id === this._state.destination);
      event.target.value = currentDestination?.name ?? '';
      return;
    }

    this.updateElement({
      destination: selectedDestination.id
    });
  };

  #priceInputHandler = (event) => {
    event.target.value = event.target.value.replace(/\D/g, '');
    this._setState({basePrice: Number(event.target.value)});
  };

  #offersChangeHandler = () => {
    const checkedOffers = this.element.querySelectorAll('.event__offer-checkbox:checked');
    this._setState({offers: [...checkedOffers].map((input) => input.value)});
  };

  #formSubmitHandler = (event) => {
    event.preventDefault();

    if (!this._state.dateFrom || !this._state.dateTo) {
      this.shake();
      return;
    }

    this.#handleFormSubmit(PointEditView.parseStateToPoint(this._state));
  };

  #deleteClickHandler = (event) => {
    event.preventDefault();
    this.#handleDeleteClick(PointEditView.parseStateToPoint(this._state));
  };

  #rollupClickHandler = (event) => {
    event.preventDefault();
    this.#handleRollupClick();
  };

  #dateFromChangeHandler = ([userDate]) => {
    const newDateFrom = convertPickerDateToUtc(userDate);
    const isDateToBeforeDateFrom = dayjs(this._state.dateTo).isBefore(newDateFrom);

    this._setState({
      dateFrom: newDateFrom,
      dateTo: isDateToBeforeDateFrom ? null : this._state.dateTo
    });
    this.#datepickerTo.set('minDate', userDate);
  };

  #dateToChangeHandler = ([userDate]) => {
    this._setState({
      dateTo: convertPickerDateToUtc(userDate),
    });
  };

  static parsePointToState(point) {
    return {
      ...point,
      isDisabled: false,
      isSaving: false,
      isDeleting: false
    };
  }

  static parseStateToPoint(state) {
    const point = {...state};

    delete point.isDisabled;
    delete point.isSaving;
    delete point.isDeleting;

    return point;
  }
}

export default PointEditView;
