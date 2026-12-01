import ListView from '../view/list-view.js';
import {render, remove} from '../framework/render.js';
import ListEmptyView from '../view/list-empty-view.js';
import SortView from '../view/sort-view.js';
import MessageView from '../view/message-view.js';
import PointPresenter from './point-presenter.js';
import NewPointPresenter from './new-point-presenter.js';
import {sorting, filter} from '../utils.js';
import {FilterType, SortType, UserAction, UpdateType} from '../const.js';
import UiBlocker from '../framework/ui-blocker/ui-blocker.js';

const Message = {
  LOADING: 'Loading...',
  FAILED_LOAD: 'Failed to load latest route information'
};
const TimeLimit = {
  LOWER_LIMIT: 0,
  UPPER_LIMIT: 1000
};

class TripPresenter {
  #messageView = null;
  #isLoading = true;
  #isLoadFailed = false;
  #container = null;
  #pointsModel = null;
  #filterModel = null;
  #newPointPresenter = null;
  #listView = new ListView();
  #sortView = null;
  #currentSortType = SortType.DAY;
  #pointPresenters = new Map();
  #listEmptyView = null;
  #handleNewPointDestroy = null;

  #uiBlocker = new UiBlocker({
    lowerLimit: TimeLimit.LOWER_LIMIT,
    upperLimit: TimeLimit.UPPER_LIMIT
  });

  constructor({container, pointsModel, filterModel, onNewPointDestroy}) {
    this.#container = container;
    this.#pointsModel = pointsModel;
    this.#filterModel = filterModel;
    this.#handleNewPointDestroy = onNewPointDestroy;

    this.#newPointPresenter = new NewPointPresenter({
      pointListContainer: this.#listView.element,
      pointsModel,
      onDataChange: this.#handleViewAction,
      onDestroy: this.#handleNewPointFormClose
    });

    this.#pointsModel.addObserver(this.#handleModelEvent);
    this.#filterModel.addObserver(this.#handleModelEvent);
  }

  get points() {
    const filterType = this.#filterModel.filter;
    const filteredPoints = filter[filterType](this.#pointsModel.points);

    return sorting[this.#currentSortType](filteredPoints);
  }

  init() {
    this.#renderTrip();
  }

  createPoint() {
    this.#currentSortType = SortType.DAY;
    this.#filterModel.setFilter(UpdateType.MAJOR, FilterType.EVERYTHING);
    remove(this.#listEmptyView);
    render(this.#listView, this.#container);
    this.#newPointPresenter.init();
  }

  #renderTrip() {
    if (this.#isLoading) {
      this.#renderMessage(Message.LOADING);
      return;
    }

    if (this.#isLoadFailed) {
      this.#renderMessage(Message.FAILED_LOAD);
      return;
    }

    if (this.points.length === 0) {
      this.#renderEmptyList();
      return;
    }

    this.#renderSort();
    render(this.#listView, this.#container);
    this.#renderPoints();
  }

  #clearTrip({resetSortType = false} = {}) {
    this.#newPointPresenter.destroy();
    this.#clearPointList();
    remove(this.#sortView);
    remove(this.#listEmptyView);

    if (resetSortType) {
      this.#currentSortType = SortType.DAY;
    }
  }

  #renderEmptyList() {
    this.#listEmptyView = new ListEmptyView({filterType: this.#filterModel.filter});
    render(this.#listEmptyView, this.#container);
  }

  #renderMessage(message) {
    this.#messageView = new MessageView({message});
    render(this.#messageView, this.#container);
  }

  #renderSort() {
    this.#sortView = new SortView({
      currentSortType: this.#currentSortType,
      onSortTypeChange: this.#handleSortTypeChange
    });
    render(this.#sortView, this.#container);
  }

  #renderPoints() {
    this.points.forEach((point) => {
      this.#renderPoint(point);
    });
  }

  #renderPoint(point) {
    const pointPresenter = new PointPresenter({
      pointListContainer: this.#listView.element,
      pointsModel: this.#pointsModel,
      onDataChange: this.#handleViewAction,
      onModeChange: this.#handleModeChange
    });

    pointPresenter.init(point);
    this.#pointPresenters.set(point.id, pointPresenter);
  }

  #clearPointList() {
    this.#pointPresenters.forEach((presenter) => presenter.destroy());
    this.#pointPresenters.clear();
  }

  #handleViewAction = async (actionType, updateType, update) => {
    this.#uiBlocker.block();

    switch (actionType) {
      case UserAction.UPDATE_POINT:
        this.#pointPresenters.get(update.id)?.setSaving();
        try {
          await this.#pointsModel.updatePoint(updateType, update);
        } catch (error) {
          this.#pointPresenters.get(update.id)?.setAborting();
        }
        break;
      case UserAction.ADD_POINT:
        this.#newPointPresenter.setSaving();
        try {
          await this.#pointsModel.addPoint(updateType, update);
        } catch (error) {
          this.#newPointPresenter.setAborting();
        }
        break;
      case UserAction.DELETE_POINT:
        this.#pointPresenters.get(update.id)?.setDeleting();
        try {
          await this.#pointsModel.deletePoint(updateType, update);
        } catch (error) {
          this.#pointPresenters.get(update.id)?.setAborting();
        }
        break;
    }

    this.#uiBlocker.unblock();
  };

  #handleModelEvent = (updateType, data) => {
    switch (updateType) {
      case UpdateType.PATCH:
        this.#pointPresenters.get(data.id).init(data);
        break;
      case UpdateType.MINOR:
        this.#clearTrip();
        this.#renderTrip();
        break;
      case UpdateType.MAJOR:
        this.#clearTrip({resetSortType: true});
        this.#renderTrip();
        break;
      case UpdateType.INIT:
        this.#isLoading = false;
        this.#isLoadFailed = data.isLoadFailed;
        remove(this.#messageView);
        this.#renderTrip();
        break;
    }
  };

  #handleModeChange = () => {
    this.#newPointPresenter.destroy();
    this.#pointPresenters.forEach((presenter) => presenter.resetView());
  };

  #handleSortTypeChange = (sortType) => {
    if (this.#currentSortType === sortType) {
      return;
    }

    this.#currentSortType = sortType;
    this.#clearPointList();
    this.#renderPoints();
  };

  #handleNewPointFormClose = () => {
    this.#handleNewPointDestroy();

    if (this.points.length === 0) {
      this.#renderEmptyList();
    }
  };

}

export default TripPresenter;
