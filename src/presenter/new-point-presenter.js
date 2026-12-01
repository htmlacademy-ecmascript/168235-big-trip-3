import {remove, render, RenderPosition} from '../framework/render.js';
import PointEditView from '../view/point-edit-view.js';
import {UserAction, UpdateType} from '../const.js';

class NewPointPresenter {
  #pointListContainer = null;
  #pointsModel = null;
  #handleDataChange = null;
  #handleDestroy = null;
  #pointEditView = null;

  constructor({pointListContainer, pointsModel, onDataChange, onDestroy}) {
    this.#pointListContainer = pointListContainer;
    this.#pointsModel = pointsModel;
    this.#handleDataChange = onDataChange;
    this.#handleDestroy = onDestroy;
  }

  init() {
    if (this.#pointEditView !== null) {
      return;
    }

    const {destinations, offers} = this.#pointsModel;

    this.#pointEditView = new PointEditView({
      destinations,
      offers,
      onFormSubmit: this.#handleFormSubmit,
      onDeleteClick: this.#handleDeleteClick
    });

    render(this.#pointEditView, this.#pointListContainer, RenderPosition.AFTERBEGIN);
    document.addEventListener('keydown', this.#escKeyDownHandler);
  }

  destroy() {
    if (this.#pointEditView === null) {
      return;
    }

    this.#handleDestroy();
    remove(this.#pointEditView);
    this.#pointEditView = null;
    document.removeEventListener('keydown', this.#escKeyDownHandler);
  }

  setSaving() {
    document.removeEventListener('keydown', this.#escKeyDownHandler);
    this.#pointEditView.updateElement({
      isDisabled: true,
      isSaving: true
    });
  }

  setAborting() {
    if (this.#pointEditView === null) {
      return;
    }

    const resetFormState = () => {
      this.#pointEditView.updateElement({
        isDisabled: false,
        isSaving: false,
        isDeleting: false
      });
      document.addEventListener('keydown', this.#escKeyDownHandler);
    };

    this.#pointEditView.shake(resetFormState);
  }

  #escKeyDownHandler = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.destroy();
    }
  };

  #handleFormSubmit = (point) => {
    this.#handleDataChange(
      UserAction.ADD_POINT,
      UpdateType.MINOR,
      point
    );
  };

  #handleDeleteClick = () => {
    this.destroy();
  };
}

export default NewPointPresenter;
