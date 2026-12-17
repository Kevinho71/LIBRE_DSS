/**
 * Seed de validación: simula MyPEs de la zona de La Ramada (Santa Cruz de la Sierra) que se registraron en la app.
 * Rubros: celulares, accesorios, telas, lavadoras y electrodomésticos. Los nombres son ficticios.
 *
 * Uso:  npx tsx src/db/seed-la-ramada.ts   (usa DATABASE_URL de .env / .env.development)
 * Es idempotente: una empresa cuyo usuario ya existe se omite. Todas entran con la clave SEED_PASSWORD.
 */
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { hashPassword } from '../shared/utils/password';

dotenv.config();
if (!process.env.DATABASE_URL) dotenv.config({ path: path.resolve(__dirname, '../../.env.development') });

const SEED_PASSWORD = 'LaRamada2026!';
const DIAS_HISTORIAL = 75;

interface ProdSeed {
  nombre: string;
  unidad?: string;
  unidadCompra?: string;
  factor?: number;
  costo: number;
  precio: number;
  /** Unidades vendidas por día en promedio (Poisson-like). */
  demanda: number;
  lead: number;
  lote: number;
}
interface EmpresaSeed {
  nombre: string;
  duenio: string;
  email: string;
  proveedor: { nombre: string; contacto: string; telefono: string };
  productos: ProdSeed[];
}

const EMPRESAS: EmpresaSeed[] = [
  {
    nombre: 'Accesorios de Teléfonos Luis',
    duenio: 'Luis Mamani',
    email: 'luis.accesorios@laramada.local',
    proveedor: { nombre: 'Importadora TecnoCruz', contacto: 'Rodrigo Suárez', telefono: '70012345' },
    productos: [
      { nombre: 'Cargador rápido tipo C 20W', costo: 28, precio: 55, demanda: 3.2, lead: 4, lote: 20 },
      { nombre: 'Cable USB tipo C 1m', costo: 6, precio: 20, demanda: 5.5, lead: 4, lote: 50 },
      { nombre: 'Cable lightning iPhone 1m', costo: 12, precio: 35, demanda: 3.0, lead: 4, lote: 30 },
      { nombre: 'Audífonos bluetooth inalámbricos', costo: 45, precio: 95, demanda: 1.6, lead: 5, lote: 12 },
      { nombre: 'Audífonos con cable jack 3.5mm', costo: 5, precio: 15, demanda: 4.0, lead: 4, lote: 50 },
      { nombre: 'Protector de pantalla vidrio templado', costo: 3, precio: 15, demanda: 7.0, lead: 4, lote: 100 },
      { nombre: 'Funda silicona Samsung A15', costo: 8, precio: 25, demanda: 2.4, lead: 4, lote: 30 },
      { nombre: 'Funda silicona Xiaomi Redmi 13', costo: 8, precio: 25, demanda: 2.2, lead: 4, lote: 30 },
      { nombre: 'Power bank 10000 mAh', costo: 75, precio: 140, demanda: 0.7, lead: 5, lote: 6 },
      { nombre: 'Parlante bluetooth portátil', costo: 55, precio: 120, demanda: 0.6, lead: 5, lote: 6 },
      { nombre: 'Soporte de celular para auto', costo: 14, precio: 35, demanda: 0.9, lead: 4, lote: 20 },
      { nombre: 'Memoria microSD 64GB', costo: 38, precio: 75, demanda: 0.8, lead: 5, lote: 10 },
    ],
  },
  {
    nombre: 'Celulares y Repuestos Don Fidel',
    duenio: 'Fidel Choque',
    email: 'fidel.celulares@laramada.local',
    proveedor: { nombre: 'Distribuidora Móvil Oriente', contacto: 'Karen Justiniano', telefono: '71123456' },
    productos: [
      { nombre: 'Celular Samsung Galaxy A15 128GB', costo: 1350, precio: 1650, demanda: 0.35, lead: 7, lote: 3 },
      { nombre: 'Celular Xiaomi Redmi 13C 128GB', costo: 1100, precio: 1380, demanda: 0.45, lead: 7, lote: 3 },
      { nombre: 'Celular Motorola G24 128GB', costo: 1250, precio: 1560, demanda: 0.3, lead: 7, lote: 3 },
      { nombre: 'Celular Tecno Spark 20 128GB', costo: 950, precio: 1220, demanda: 0.4, lead: 7, lote: 3 },
      { nombre: 'Celular básico con teclas', costo: 120, precio: 190, demanda: 0.5, lead: 6, lote: 10 },
      { nombre: 'Pantalla repuesto Samsung A15', costo: 190, precio: 330, demanda: 0.25, lead: 8, lote: 4 },
      { nombre: 'Pantalla repuesto Redmi 13C', costo: 160, precio: 290, demanda: 0.25, lead: 8, lote: 4 },
      { nombre: 'Batería repuesto universal', costo: 35, precio: 90, demanda: 0.6, lead: 6, lote: 10 },
      { nombre: 'Chip prepago con saldo', costo: 8, precio: 15, demanda: 3.5, lead: 3, lote: 100 },
      { nombre: 'Cargador original carga rápida', costo: 40, precio: 85, demanda: 1.2, lead: 6, lote: 12 },
      { nombre: 'Smartwatch deportivo', costo: 130, precio: 240, demanda: 0.3, lead: 8, lote: 5 },
    ],
  },
  {
    nombre: 'Telas Rosario',
    duenio: 'Rosario Guzmán',
    email: 'rosario.telas@laramada.local',
    proveedor: { nombre: 'Textiles Santa Cruz Mayorista', contacto: 'Julio Parada', telefono: '72234567' },
    productos: [
      { nombre: 'Tela algodón estampado', unidad: 'metro', unidadCompra: 'rollo', factor: 50, costo: 14, precio: 25, demanda: 9, lead: 6, lote: 50 },
      { nombre: 'Tela poliéster liso', unidad: 'metro', unidadCompra: 'rollo', factor: 50, costo: 9, precio: 18, demanda: 11, lead: 6, lote: 50 },
      { nombre: 'Tela gabardina', unidad: 'metro', unidadCompra: 'rollo', factor: 40, costo: 20, precio: 38, demanda: 6, lead: 7, lote: 40 },
      { nombre: 'Tela jean', unidad: 'metro', unidadCompra: 'rollo', factor: 40, costo: 28, precio: 50, demanda: 4, lead: 7, lote: 40 },
      { nombre: 'Tela raso satinado', unidad: 'metro', unidadCompra: 'rollo', factor: 30, costo: 16, precio: 32, demanda: 5, lead: 7, lote: 30 },
      { nombre: 'Tela tul', unidad: 'metro', unidadCompra: 'rollo', factor: 30, costo: 7, precio: 15, demanda: 5.5, lead: 7, lote: 30 },
      { nombre: 'Tela polar', unidad: 'metro', unidadCompra: 'rollo', factor: 30, costo: 22, precio: 40, demanda: 3, lead: 8, lote: 30 },
      { nombre: 'Tela para cortinas', unidad: 'metro', unidadCompra: 'rollo', factor: 30, costo: 24, precio: 45, demanda: 2.5, lead: 8, lote: 30 },
      { nombre: 'Hilo de coser (cono)', costo: 4, precio: 9, demanda: 6, lead: 4, lote: 50 },
      { nombre: 'Cierre de 20 cm', costo: 1.2, precio: 3, demanda: 14, lead: 4, lote: 200 },
      { nombre: 'Botones surtidos (bolsa)', costo: 3, precio: 8, demanda: 4, lead: 4, lote: 40 },
      { nombre: 'Elástico blanco (metro)', unidad: 'metro', costo: 1, precio: 3, demanda: 12, lead: 4, lote: 100 },
    ],
  },
  {
    nombre: 'Lavadoras y Electro Hogar Mendoza',
    duenio: 'Carlos Mendoza',
    email: 'carlos.electro@laramada.local',
    proveedor: { nombre: 'Electro Import Bolivia', contacto: 'Patricia Vaca', telefono: '73345678' },
    productos: [
      { nombre: 'Lavadora automática 8 kg', costo: 2300, precio: 2890, demanda: 0.12, lead: 12, lote: 2 },
      { nombre: 'Lavadora semiautomática 10 kg', costo: 1250, precio: 1590, demanda: 0.2, lead: 12, lote: 2 },
      { nombre: 'Refrigerador no frost 300 L', costo: 3200, precio: 3990, demanda: 0.08, lead: 14, lote: 1 },
      { nombre: 'Cocina a gas 4 hornallas', costo: 780, precio: 1050, demanda: 0.15, lead: 10, lote: 2 },
      { nombre: 'Licuadora 1.5 L', costo: 130, precio: 210, demanda: 0.7, lead: 7, lote: 6 },
      { nombre: 'Plancha a vapor', costo: 85, precio: 150, demanda: 0.6, lead: 7, lote: 6 },
      { nombre: 'Ventilador de pie', costo: 150, precio: 250, demanda: 0.9, lead: 7, lote: 6 },
      { nombre: 'Arrocera eléctrica 1.8 L', costo: 120, precio: 195, demanda: 0.5, lead: 7, lote: 6 },
      { nombre: 'Microondas 20 L', costo: 480, precio: 690, demanda: 0.18, lead: 10, lote: 2 },
      { nombre: 'Televisor LED 43 pulgadas', costo: 1450, precio: 1850, demanda: 0.14, lead: 12, lote: 2 },
      { nombre: 'Aire acondicionado split 12000 BTU', costo: 2600, precio: 3350, demanda: 0.1, lead: 14, lote: 1 },
      { nombre: 'Hervidor eléctrico', costo: 60, precio: 110, demanda: 0.8, lead: 7, lote: 10 },
    ],
  },
  {
    nombre: 'Electrodomésticos Doña Eulalia',
    duenio: 'Eulalia Rojas',
    email: 'eulalia.electro@laramada.local',
    proveedor: { nombre: 'Comercial Línea Blanca Cruceña', contacto: 'Marcelo Terrazas', telefono: '74456789' },
    productos: [
      { nombre: 'Batidora de mano', costo: 70, precio: 125, demanda: 0.6, lead: 6, lote: 8 },
      { nombre: 'Sandwichera', costo: 55, precio: 100, demanda: 0.7, lead: 6, lote: 8 },
      { nombre: 'Freidora de aire 4 L', costo: 260, precio: 390, demanda: 0.45, lead: 8, lote: 4 },
      { nombre: 'Olla arrocera 1 L', costo: 80, precio: 140, demanda: 0.5, lead: 6, lote: 6 },
      { nombre: 'Estufa eléctrica de 2 hornillas', costo: 115, precio: 185, demanda: 0.35, lead: 8, lote: 4 },
      { nombre: 'Ventilador de mesa', costo: 85, precio: 140, demanda: 1.1, lead: 6, lote: 10 },
      { nombre: 'Radio parlante con USB', costo: 60, precio: 110, demanda: 0.55, lead: 6, lote: 8 },
      { nombre: 'Cafetera eléctrica', costo: 90, precio: 155, demanda: 0.3, lead: 8, lote: 5 },
      { nombre: 'Foco LED 12W (caja x10)', costo: 35, precio: 60, demanda: 1.4, lead: 5, lote: 20 },
      { nombre: 'Extensión eléctrica 5 m', costo: 14, precio: 30, demanda: 2.2, lead: 5, lote: 30 },
      { nombre: 'Termo eléctrico de agua', costo: 95, precio: 160, demanda: 0.4, lead: 8, lote: 5 },
    ],
  },
  {
    nombre: 'Tecno Mix Los Pozos',
    duenio: 'Jhoselin Vargas',
    email: 'jhoselin.tecnomix@laramada.local',
    proveedor: { nombre: 'Mayorista Tecno Express', contacto: 'Daniel Ribera', telefono: '75567890' },
    productos: [
      { nombre: 'Celular Infinix Hot 40i 128GB', costo: 880, precio: 1130, demanda: 0.4, lead: 7, lote: 3 },
      { nombre: 'Celular Realme C55 256GB', costo: 1180, precio: 1480, demanda: 0.25, lead: 7, lote: 3 },
      { nombre: 'Funda antigolpes universal', costo: 6, precio: 20, demanda: 4.5, lead: 4, lote: 50 },
      { nombre: 'Vidrio templado 9D', costo: 2.5, precio: 12, demanda: 6.5, lead: 4, lote: 100 },
      { nombre: 'Cargador de auto doble USB', costo: 12, precio: 30, demanda: 1.0, lead: 4, lote: 20 },
      { nombre: 'Tablet 10 pulgadas 64GB', costo: 700, precio: 920, demanda: 0.15, lead: 9, lote: 2 },
      { nombre: 'Mouse inalámbrico', costo: 18, precio: 40, demanda: 1.1, lead: 5, lote: 20 },
      { nombre: 'Teclado USB', costo: 25, precio: 55, demanda: 0.6, lead: 5, lote: 12 },
      { nombre: 'Parlante bluetooth con luces', costo: 70, precio: 135, demanda: 0.5, lead: 6, lote: 8 },
      { nombre: 'Cámara web HD', costo: 40, precio: 85, demanda: 0.3, lead: 6, lote: 8 },
    ],
  },
];

// Generador pseudoaleatorio determinista (mulberry32) para que el seed sea reproducible.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function poisson(lambda: number, rand: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L && k < 200);
  return k - 1;
}
const iso = (d: Date) => d.toISOString().slice(0, 10);

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 2,
  });
  const hash = await hashPassword(SEED_PASSWORD);
  const hoy = new Date();
  hoy.setUTCHours(12, 0, 0, 0);
  const resumen: Array<{ empresa: string; id: string; productos: number; transacciones: number }> = [];

  for (const [idx, e] of EMPRESAS.entries()) {
    const existe = await pool.query('select 1 from usuario where email = $1', [e.email]);
    if (existe.rowCount) {
      console.log(`· ${e.nombre}: ya existe, se omite`);
      continue;
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const emp = await client.query(
        `insert into empresa (nombre, plan, tope_capital_pedido) values ($1, 'gratuito', 15000) returning id`,
        [e.nombre],
      );
      const empresaId: string = emp.rows[0].id;
      await client.query("select set_config('app.empresa_id', $1, true)", [empresaId]);
      await client.query(
        `insert into usuario (empresa_id, nombre, email, password_hash, rol) values ($1,$2,$3,$4,'administrador')`,
        [empresaId, e.duenio, e.email, hash],
      );
      const prov = await client.query(
        `insert into proveedor (empresa_id, nombre, contacto, telefono) values ($1,$2,$3,$4) returning id`,
        [empresaId, e.proveedor.nombre, e.proveedor.contacto, e.proveedor.telefono],
      );
      const proveedorId: string = prov.rows[0].id;

      const rand = rng(1000 + idx * 7919);
      let nTrx = 0;

      for (const [pi, p] of e.productos.entries()) {
        const sku = `LR${idx + 1}-${String(pi + 1).padStart(3, '0')}`;
        const factor = p.factor ?? 1;
        const unidad = p.unidad ?? 'unidad';
        const costoPedido = p.costo * p.lote > 3000 ? 80 : 40;
        const stockMin = Math.max(1, Math.round(p.demanda * p.lead * 1.3));
        const pr = await client.query(
          `insert into producto (empresa_id, sku, nombre, unidad_medida, unidad_compra, factor_conversion,
             costo_unitario, precio_venta, costo_pedido, stock_actual, stock_minimo_manual, origen_dato)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,$10,'manual') returning id`,
          [empresaId, sku, p.nombre, unidad, p.unidadCompra ?? null, factor, p.costo, p.precio, costoPedido, stockMin],
        );
        const productoId: string = pr.rows[0].id;
        await client.query(
          `insert into producto_proveedor (empresa_id, producto_id, proveedor_id, costo_compra, lead_time_dias, costo_pedido, lote_minimo, es_principal)
           values ($1,$2,$3,$4,$5,$6,$7,true)`,
          [empresaId, productoId, proveedorId, p.costo, p.lead, costoPedido, p.lote],
        );

        // Simulación día a día: stock inicial, ventas ~Poisson con fin de semana más fuerte y reposición al llegar al punto de pedido.
        // Las filas se acumulan y se insertan en un solo INSERT por producto (evita miles de viajes a Neon).
        let stock = 0;
        const filas: Array<[string, number, number | null, string, string, string | null]> = []; // tipo, cant, precio, estado, fecha, motivo
        const reponer = (fecha: string, cant: number, motivo: string) => {
          stock += cant;
          filas.push(['ingreso', cant, null, 'contado', fecha, motivo]);
        };
        const cicloDias = Math.max(14, p.lead * 3);
        const lotePedido = Math.max(p.lote, Math.ceil(p.demanda * cicloDias));
        let pendientes: Array<{ llega: number; cant: number }> = [];
        reponer(iso(new Date(hoy.getTime() - DIAS_HISTORIAL * 86400000)), Math.ceil(lotePedido * 1.2), 'Inventario inicial');

        for (let d = DIAS_HISTORIAL - 1; d >= 0; d--) {
          const fecha = new Date(hoy.getTime() - d * 86400000);
          const iDia = DIAS_HISTORIAL - 1 - d;
          for (const o of pendientes.filter((x) => x.llega <= iDia)) reponer(iso(fecha), o.cant, 'Compra a proveedor');
          pendientes = pendientes.filter((x) => x.llega > iDia); // las recibidas ya no cuentan como "en camino"
          const dow = fecha.getUTCDay();
          const factorDia = dow === 6 ? 1.5 : dow === 0 ? 0.4 : 1;
          // Los productos de venta lenta (<1/día) se venden de a 1; los rápidos por pedidos de 1–3 unidades.
          const lam = p.demanda * factorDia;
          let vendidas = p.demanda < 1 ? poisson(lam, rand) : poisson(lam / 1.5, rand) * (1 + Math.floor(rand() * 2));
          if (p.unidad === 'metro') vendidas = Math.round(vendidas * (1 + rand()));
          vendidas = Math.min(vendidas, stock);
          if (vendidas > 0) {
            stock -= vendidas;
            const precio = Math.round(p.precio * (rand() < 0.1 ? 0.95 : 1) * 100) / 100;
            filas.push(['venta', vendidas, precio, rand() < 0.06 ? 'credito_pendiente' : 'contado', iso(fecha), null]);
          }
          const enCamino = pendientes.reduce((a, x) => a + x.cant, 0);
          const puntoPedido = Math.ceil(p.demanda * p.lead * 1.3);
          if (stock + enCamino <= puntoPedido && d > p.lead) {
            pendientes.push({ llega: iDia + p.lead, cant: lotePedido });
          }
        }
        await client.query(
          `insert into transaccion (empresa_id, producto_id, tipo, cantidad, costo_unitario_historico, precio_venta_historico, estado_pago, fecha_evento, motivo)
           select $1, $2, t, c, $3, pr, ep, fe::date, m
           from unnest($4::text[], $5::numeric[], $6::numeric[], $7::text[], $8::text[], $9::text[]) as x(t, c, pr, ep, fe, m)`,
          [empresaId, productoId, p.costo, filas.map((f) => f[0]), filas.map((f) => f[1]), filas.map((f) => f[2]), filas.map((f) => f[3]), filas.map((f) => f[4]), filas.map((f) => f[5])],
        );
        nTrx += filas.length;
        await client.query('update producto set stock_actual = $1 where id = $2', [stock, productoId]);
      }
      await client.query('COMMIT');
      resumen.push({ empresa: e.nombre, id: empresaId, productos: e.productos.length, transacciones: nTrx });
      console.log(`✔ ${e.nombre}: ${e.productos.length} productos, ${nTrx} transacciones`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // Recalcula ABC, EOQ/ROP y sistemas P/Q con el motor real para que el dashboard tenga datos.
  const { dssService } = await import('../modules/dss/dss.service.js');
  const crypto = await import('crypto');
  for (const r of resumen) {
    const jobId = crypto.randomUUID();
    await dssService.recalcularAbc(r.id, jobId);
    await dssService.recalcularEoqRop(r.id, jobId);
    await dssService.recalcularSistemas(r.id, jobId);
    console.log(`  ↳ motor DSS recalculado: ${r.empresa}`);
  }
  await pool.end();
  console.log(`\nListo. Clave de todos los usuarios: ${SEED_PASSWORD}`);
  EMPRESAS.forEach((e) => console.log(`  ${e.email}  →  ${e.nombre}`));
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
