import {render, replace, remove, RenderPosition} from '../framework/render.js';
import TripInfoView from '../view/trip-info-view.js';
import {getTripTitle, getTripDates, getTripCost} from '../utils.js';

class TripInfoPresenter {
  #container = null;
  #pointsModel = null;
  #tripInfoView = null;

  constructor({container, pointsModel}) {
    this.#container = container;
    this.#pointsModel = pointsModel;

    this.#pointsModel.addObserver(this.#handleModelEvent);
  }

  init() {
    const previousTripInfoView = this.#tripInfoView;
    const {points, destinations, offers} = this.#pointsModel;

    if (points.length === 0) {
      remove(this.#tripInfoView);
      this.#tripInfoView = null;
      return;
    }

    this.#tripInfoView = new TripInfoView({
      title: getTripTitle(points, destinations),
      dates: getTripDates(points),
      cost: getTripCost(points, offers)
    });

    if (previousTripInfoView === null) {
      render(this.#tripInfoView, this.#container, RenderPosition.AFTERBEGIN);
      return;
    }

    replace(this.#tripInfoView, previousTripInfoView);
    remove(previousTripInfoView);
  }

  #handleModelEvent = () => {
    this.init();
  };
}

export default TripInfoPresenter;
