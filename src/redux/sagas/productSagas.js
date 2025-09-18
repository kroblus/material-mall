import { call, put, takeEvery } from 'redux-saga/effects';
import { FETCH_PRODUCTS_REQUEST, fetchProductsSuccess, fetchProductsFailure } from '../actions/productActions';
import { fetchProductsApi } from '../api/productApi';

function* fetchProducts() {
    try {
        const products = yield call(fetchProductsApi);
        yield put(fetchProductsSuccess(products));
    } catch (error) {
        yield put(fetchProductsFailure(error.message));
    }
}

export function* watchFetchProducts() {
    yield takeEvery(FETCH_PRODUCTS_REQUEST, fetchProducts);
}
