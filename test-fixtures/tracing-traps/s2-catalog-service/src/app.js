const express = require('express');
const middleware = require('./middleware');
const { listProducts, getProduct } = require('./handlers/products');
const { listCategories } = require('./handlers/categories');
const { search } = require('./handlers/search');

const app = express();
for (const mw of middleware) app.use(mw);

app.get('/products', listProducts);
app.get('/products/:id', getProduct);
app.get('/categories', listCategories);
app.get('/search', search);

module.exports = app;
