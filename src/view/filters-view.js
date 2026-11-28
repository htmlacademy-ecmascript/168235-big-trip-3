import AbstractView from '../framework/view/abstract-view.js';
import {capitalize} from '../utils.js';

function createFilterItemTemplate(filter, currentFilterType) {
  const {type, count} = filter;

  return /* HTML */ `<div class="trip-filters__filter">
                  <input id="filter-${type}" class="trip-filters__filter-input  visually-hidden" type="radio" name="trip-filter" value="${type}" ${type === currentFilterType ? 'checked' : ''} ${count === 0 ? 'disabled' : ''}>
                  <label class="trip-filters__filter-label" for="filter-${type}">${capitalize(type)}</label>
                </div>`;
}

function createFiltersTemplate(filters, currentFilterType) {
  return /* HTML */ `<form class="trip-filters" action="#" method="get">
                ${filters.map((filter) => createFilterItemTemplate(filter, currentFilterType)).join('')}

                <button class="visually-hidden" type="submit">Accept filter</button>
              </form>`;
}

class FiltersView extends AbstractView {
  #filters = [];
  #currentFilterType = null;
  #handleFilterTypeChange = null;

  constructor({filters, currentFilterType, onFilterTypeChange}) {
    super();
    this.#filters = filters;
    this.#currentFilterType = currentFilterType;
    this.#handleFilterTypeChange = onFilterTypeChange;

    this.element.addEventListener('change', this.#filterTypeChangeHandler);
  }

  get template() {
    return createFiltersTemplate(this.#filters, this.#currentFilterType);
  }

  #filterTypeChangeHandler = (event) => {
    this.#handleFilterTypeChange(event.target.value);
  };
}

export default FiltersView;
