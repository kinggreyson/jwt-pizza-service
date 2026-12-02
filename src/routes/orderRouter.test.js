const { randomName, createAdminUser } = require('../testFunctions');
  const request = require('supertest');
  const app = require('../service');

let adminAuth;
let adminUser;
let testAuth;

beforeAll(async () => {
    adminUser = await createAdminUser();
    const adminLoginResult = await request(app).put('/api/auth').send(adminUser);
    adminAuth = adminLoginResult.body.token;
    const user = { name: randomName(), email: randomName() + '@test.com', password: 'a' };
    const userLoginResult = await request(app).post('/api/auth').send(user);
    testAuth = userLoginResult.body.token;
});

test ('get Menu', async () => {
    const result = await request(app).get('/api/order/menu');
    expect (result.status).toBe(200);
    expect (Array.isArray(result.body)).toBe(true);
})

test ('Add a new item', async () => {
    const result = await request(app)
        .put('/api/order/menu')
        .set('Authorization', `Bearer ${adminAuth}`)
        .send({ title: randomName(), description : 'Delicious', image: 'DessertPizza.png', price: 20.00 });
    expect(result.status).toBe(200);
})

test ('get orders', async () => {
    const result = await request(app)
        .get('/api/order')
        .set('Authorization', `Bearer ${testAuth}`);
    expect (result.status).toBe(200);
})

test('non-admin cannot toggle chaos', async () => {
  const user = { name: 'chaos diner', email: `chaos${Date.now()}@test.com`, password: 'diner' };
  const reg = await request(app).post('/api/auth').send(user);

  const res = await request(app)
    .put('/api/order/chaos/true')
    .set('Authorization', `Bearer ${reg.body.token}`);

  expect(res.status).toBe(200);
  expect(res.body.chaos).toBe(false);
});

test('admin can toggle chaos and orders fail when it is on', async () => {
  const admin = await createAdminUser();
  const login = await request(app).put('/api/auth').send({ email: admin.email, password: admin.password });
  const token = login.body.token;

  const on = await request(app).put('/api/order/chaos/true').set('Authorization', `Bearer ${token}`);
  expect(on.body.chaos).toBe(true);

  jest.spyOn(Math, 'random').mockReturnValue(0.1); // below 0.5, so chaos always triggers
  const order = await request(app)
    .post('/api/order')
    .set('Authorization', `Bearer ${token}`)
    .send({ franchiseId: 1, storeId: 1, items: [{ menuId: 1, description: 'Veggie', price: 0.05 }] });
  Math.random.mockRestore();

  expect(order.status).toBe(500);

  const off = await request(app).put('/api/order/chaos/false').set('Authorization', `Bearer ${token}`);
  expect(off.body.chaos).toBe(false);
});