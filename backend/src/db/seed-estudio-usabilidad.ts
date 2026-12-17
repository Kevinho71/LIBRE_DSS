/**
 * Siembra los datos del estudio de usabilidad (6 participantes, 1 empresa cada uno).
 * Por participante, en orden: crear cuenta -> registrar producto -> registrar venta -> ingesta con IA
 * (la ingesta de inventario crea 4-5 productos con origen 'ocr' a la hora de la ingesta).
 *
 * Uso (con DATABASE_URL apuntando a la BD del estudio, TZ=UTC como en Lambda):
 *   TZ=UTC FECHA_ESTUDIO=2026-11-27 npx tsx src/db/seed-estudio-usabilidad.ts
 *
 * Las horas son hora de Bolivia (UTC-4). Pasan por los handlers reales (zod + servicios) con `fechaHora`.
 */
import { handler } from '../index';
import { aiRepository } from '../modules/ai/ai.repository';

const FECHA = process.env.FECHA_ESTUDIO ?? '2026-11-27';
const PASSWORD = process.env.PASSWORD_ESTUDIO ?? 'Estudio2026!';

interface Prod { nombre: string; sku?: string; costo: number; precio: number; stock: number }
interface Participante {
  empresa: string;
  usuario: string;
  email: string;
  horas: [string, string, string, string]; // cuenta, producto, venta, ingesta
  producto: Prod;
  cantidadVenta: number;
  ingesta: Prod[];
}

const P: Participante[] = [
  {
    empresa: 'Tecnocell Bolivia', usuario: 'Arturo', email: 'ArtuX12@gmail.com',
    horas: ['12:31:11', '12:33:05', '12:33:40', '12:35:15'],
    producto: { nombre: 'Cargador rápido USB-C 20W', sku: 'TC-001', costo: 45, precio: 80, stock: 30 },
    cantidadVenta: 2,
    ingesta: [
      { nombre: 'Funda silicona iPhone 13', costo: 15, precio: 35, stock: 25 },
      { nombre: 'Vidrio templado Samsung A14', costo: 6, precio: 20, stock: 60 },
      { nombre: 'Audífonos Bluetooth TWS', costo: 55, precio: 110, stock: 18 },
      { nombre: 'Cable USB-C 1m', costo: 8, precio: 25, stock: 50 },
      { nombre: 'Power bank 10000mAh', costo: 85, precio: 160, stock: 12 },
    ],
  },
  {
    empresa: 'TIENDA MULTICELL', usuario: 'Silvia', email: 'SilGua87@gmail.com',
    horas: ['12:44:11', '12:45:05', '12:45:23', '12:47:23'],
    producto: { nombre: 'Celular Xiaomi Redmi 12 128GB', sku: 'MC-001', costo: 780, precio: 990, stock: 8 },
    cantidadVenta: 1,
    ingesta: [
      { nombre: 'Protector de pantalla hidrogel', costo: 5, precio: 18, stock: 70 },
      { nombre: 'Cargador Samsung 25W original', costo: 50, precio: 95, stock: 20 },
      { nombre: 'Parlante Bluetooth JBL Go', costo: 120, precio: 210, stock: 9 },
      { nombre: 'Memoria microSD 64GB', costo: 28, precio: 55, stock: 35 },
    ],
  },
  {
    empresa: 'Modas Gris', usuario: 'Ricardo', email: 'RicoM25@gmail.com',
    horas: ['12:51:41', '12:52:51', '12:54:27', '12:56:55'],
    producto: { nombre: 'Polera básica algodón', sku: 'MG-001', costo: 35, precio: 70, stock: 40 },
    cantidadVenta: 3,
    ingesta: [
      { nombre: 'Jeans pitillo mujer', costo: 90, precio: 180, stock: 22 },
      { nombre: 'Casaca denim unisex', costo: 140, precio: 260, stock: 10 },
      { nombre: 'Vestido casual floral', costo: 85, precio: 170, stock: 14 },
      { nombre: 'Buzo deportivo hombre', costo: 75, precio: 150, stock: 16 },
    ],
  },
  {
    empresa: 'Dismac - La Ramada', usuario: 'Juan', email: '12Ju13an@gmail.com',
    horas: ['13:05:31', '13:07:11', '13:08:03', '13:09:45'],
    producto: { nombre: 'Licuadora Oster 600W', sku: 'DR-001', costo: 320, precio: 450, stock: 10 },
    cantidadVenta: 1,
    ingesta: [
      { nombre: 'Plancha a vapor Philips', costo: 210, precio: 320, stock: 8 },
      { nombre: 'Microondas LG 20L', costo: 780, precio: 1050, stock: 5 },
      { nombre: 'Ventilador de pie 16"', costo: 190, precio: 290, stock: 12 },
      { nombre: 'Hervidor eléctrico 1.7L', costo: 95, precio: 160, stock: 15 },
      { nombre: 'Sandwichera 2 puestos', costo: 70, precio: 120, stock: 18 },
    ],
  },
  {
    empresa: 'Electrodomesticos Luana Santa Cruz', usuario: 'Mar Luana', email: 'Mar_Lua2509@gmail.com',
    horas: ['13:46:52', '13:48:11', '13:49:37', '13:52:28'],
    producto: { nombre: 'Refrigerador Mabe 250L', sku: 'LU-001', costo: 2400, precio: 3100, stock: 4 },
    cantidadVenta: 1,
    ingesta: [
      { nombre: 'Cocina a gas 4 hornallas', costo: 900, precio: 1300, stock: 6 },
      { nombre: 'Lavadora automática 8kg', costo: 1900, precio: 2500, stock: 3 },
      { nombre: 'Televisor LED 43"', costo: 1700, precio: 2200, stock: 5 },
      { nombre: 'Arrocera eléctrica 1.8L', costo: 120, precio: 190, stock: 14 },
    ],
  },
  {
    empresa: 'Luxury brand', usuario: 'Herlan', email: 'HerlanMartinez99@gmail.com',
    horas: ['14:09:17', '14:10:02', '14:11:19', '14:13:22'],
    producto: { nombre: 'Reloj de pulsera acero', sku: 'LB-001', costo: 180, precio: 350, stock: 12 },
    cantidadVenta: 1,
    ingesta: [
      { nombre: 'Billetera de cuero hombre', costo: 60, precio: 130, stock: 20 },
      { nombre: 'Perfume importado 100ml', costo: 220, precio: 420, stock: 10 },
      { nombre: 'Lentes de sol polarizados', costo: 70, precio: 160, stock: 18 },
      { nombre: 'Cinturón de cuero', costo: 45, precio: 100, stock: 25 },
      { nombre: 'Gorra bordada premium', costo: 30, precio: 75, stock: 30 },
    ],
  },
];

const iso = (hora: string) => `${FECHA}T${hora}-04:00`;

async function api(method: string, path: string, body?: unknown, token?: string): Promise<any> {
  const res = await handler({
    rawPath: `/api/v1${path}`,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    requestContext: { http: { method, path } },
    body: body ? JSON.stringify(body) : null,
  });
  const json = JSON.parse(res.body);
  if (res.statusCode >= 400) throw new Error(`${method} ${path} -> ${res.statusCode}: ${res.body}`);
  return json.data ?? json;
}

async function main() {
  for (const p of P) {
    const [hCuenta, hProd, hVenta, hIngesta] = p.horas;

    const reg = await api('POST', '/auth/register', {
      nombreEmpresa: p.empresa, nombreUsuario: p.usuario, email: p.email,
      password: PASSWORD, plan: 'gratuito', fechaHora: iso(hCuenta),
    });
    const token: string = reg.token;
    const empresaId: string = reg.empresa.id;

    const prod = await api('POST', '/productos', {
      nombre: p.producto.nombre, sku: p.producto.sku, costoUnitario: p.producto.costo,
      precioVenta: p.producto.precio, stockActual: p.producto.stock,
      origenDato: 'manual', fechaHora: iso(hProd),
    }, token);

    await api('POST', '/transacciones/venta', {
      productoId: prod.id, cantidad: p.cantidadVenta, fechaHora: iso(hVenta),
    }, token);

    // Ingesta con IA (modo inventario): registro de la ingesta + productos 'ocr' a la hora de la ingesta.
    await aiRepository.createIngesta({
      empresaId,
      s3Key: `recibos/${empresaId}/estudio-usabilidad-inventario.jpg`,
      estado: 'pendiente',
      fechaEvento: FECHA,
      items: {
        fecha: FECHA,
        items: p.ingesta.map((i) => ({
          descripcion: i.nombre, cantidad: i.stock, precioUnitario: i.precio, costoUnitario: i.costo,
          productoId: null, nombreProducto: null, sku: null, similitud: null,
        })),
      },
      llaveIdempotencia: `estudio-${empresaId.slice(0, 8)}`,
      createdAt: new Date(iso(hIngesta)),
    });
    for (const i of p.ingesta) {
      await api('POST', '/productos', {
        nombre: i.nombre, costoUnitario: i.costo, precioVenta: i.precio, stockActual: i.stock,
        origenDato: 'ocr', fechaHora: iso(hIngesta),
      }, token);
    }
    console.log(`OK ${p.empresa} (${p.email}) ${hCuenta} -> ${hIngesta}`);
  }
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
