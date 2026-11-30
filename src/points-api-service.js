import ApiService from './framework/api-service.js';

const Method = {
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE'
};

const Url = {
  POINTS: 'points',
  DESTINATIONS: 'destinations',
  OFFERS: 'offers'
};

class PointsApiService extends ApiService {
  get points() {
    return this._load({url: Url.POINTS})
      .then(ApiService.parseResponse);
  }

  get destinations() {
    return this._load({url: Url.DESTINATIONS})
      .then(ApiService.parseResponse);
  }

  get offers() {
    return this._load({url: Url.OFFERS})
      .then(ApiService.parseResponse);
  }

  async updatePoint(point) {
    const response = await this._load({
      url: `${Url.POINTS}/${point.id}`,
      method: Method.PUT,
      body: JSON.stringify(this.#adaptToServer(point)),
      headers: new Headers({'Content-Type': 'application/json'})
    });

    return ApiService.parseResponse(response);
  }

  async addPoint(point) {
    const adaptedPoint = this.#adaptToServer(point);
    delete adaptedPoint.id;

    const response = await this._load({
      url: Url.POINTS,
      method: Method.POST,
      body: JSON.stringify(adaptedPoint),
      headers: new Headers({'Content-Type': 'application/json'})
    });

    return ApiService.parseResponse(response);
  }

  async deletePoint(point) {
    await this._load({
      url: `${Url.POINTS}/${point.id}`,
      method: Method.DELETE
    });
  }

  #adaptToServer(point) {
    const adaptedPoint = {
      ...point,
      'base_price': point.basePrice,
      'date_from': new Date(point.dateFrom).toISOString(),
      'date_to': new Date(point.dateTo).toISOString(),
      'is_favorite': point.isFavorite
    };

    delete adaptedPoint.basePrice;
    delete adaptedPoint.dateFrom;
    delete adaptedPoint.dateTo;
    delete adaptedPoint.isFavorite;

    return adaptedPoint;
  }
}

export default PointsApiService;
