/**
 * Bluetooth Thermal Printer Driver — Dual Mode
 * 
 * Soporta dos backends:
 *   1) Web Bluetooth (navigator.bluetooth) → para uso desde navegador desktop.
 *   2) @capacitor-community/bluetooth-le → para APK nativa Android.
 * 
 * La detección es automática: si estamos corriendo dentro de Capacitor, se
 * usa el plugin nativo. Si no, fallback a Web Bluetooth.
 */

import { Sale } from '../types';
import { Capacitor } from '@capacitor/core';
import { BleClient, numbersToDataView } from '@capacitor-community/bluetooth-le';

export type PrinterSize = '58mm' | '80mm';

export interface BluetoothPrinterState {
  device: any | null;
  characteristic: any | null;
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  errorMsg?: string;
  printerSize: PrinterSize;
}

// UUIDs de servicios estándar para impresoras BLE térmicas ESC/POS
const PRINTER_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb', // Estándar BLE POS
  '0000e7e1-0000-1000-8000-00805f9b34fb', // Custom BLE receipt printers
  '49535343-fe7d-41aa-8bbb-857080d4115c', // ISSC BLE POS
  '0000ff00-0000-1000-8000-00805f9b34fb', // Generic custom POS
  '00001101-0000-1000-8000-00805f9b34fb'  // SPP RFCOMM
];

export class EscPosBuilder {
  private encoder = new TextEncoder();
  private buffer: number[] = [];

  constructor() {
    this.init();
  }

  init() {
    this.buffer.push(0x1B, 0x40); // ESC @
    return this;
  }

  write(data: string) {
    const cleanData = data
      .replace(/[áÁ]/g, 'a').replace(/[éÉ]/g, 'e').replace(/[íÍ]/g, 'i')
      .replace(/[óÓ]/g, 'o').replace(/[úÚ]/g, 'u').replace(/[ñÑ]/g, 'n')
      .replace(/ü/g, 'u');
    const encoded = this.encoder.encode(cleanData);
    this.buffer.push(...Array.from(encoded));
    return this;
  }

  writeLine(data: string = '') { return this.write(data + '\n'); }
  alignLeft()   { this.buffer.push(0x1B, 0x61, 0x00); return this; }
  alignCenter() { this.buffer.push(0x1B, 0x61, 0x01); return this; }
  alignRight()  { this.buffer.push(0x1B, 0x61, 0x02); return this; }
  bold(enabled: boolean) { this.buffer.push(0x1B, 0x45, enabled ? 0x01 : 0x00); return this; }
  doubleSize(enabled: boolean) { this.buffer.push(0x1D, 0x21, enabled ? 0x11 : 0x00); return this; }
  feed(lines: number = 1) { this.buffer.push(0x1B, 0x64, lines); return this; }
  cut() { this.buffer.push(0x1D, 0x56, 0x41, 0x03); return this; }

  getBuffer(): Uint8Array {
    return new Uint8Array(this.buffer);
  }
}

export function formatRow(left: string, right: string, width: number): string {
  const leftLen = left.length;
  const rightLen = right.length;
  const spacesNeeded = width - leftLen - rightLen;
  if (spacesNeeded <= 0) {
    const maxLeftLen = Math.max(0, width - rightLen - 1);
    return left.substring(0, maxLeftLen) + ' ' + right;
  }
  return left + ' '.repeat(spacesNeeded) + right;
}

export function buildReceiptBytes(sale: Sale, size: PrinterSize, businessSettings: {
  businessName: string;
  address: string;
  phone: string;
  ticketMessage: string;
  currencySymbol: string;
}): Uint8Array {
  const builder = new EscPosBuilder();
  const width = size === '58mm' ? 32 : 48;
  const currency = businessSettings.currencySymbol;

  builder.alignCenter().bold(true).doubleSize(true).writeLine('LL').doubleSize(false);
  builder.writeLine(businessSettings.businessName.toUpperCase()).bold(false);
  builder.writeLine(businessSettings.address);
  builder.writeLine(`Tel: ${businessSettings.phone}`);
  builder.writeLine('-'.repeat(width));

  builder.alignLeft();
  builder.writeLine(formatRow('FOLIO:', sale.invoiceNumber, width));
  builder.writeLine(formatRow('CLIENTE:', (sale.customerName || 'Cliente General').toUpperCase(), width));
  const dateStr = new Date(sale.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = new Date(sale.date).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
  builder.writeLine(formatRow('FECHA:', dateStr, width));
  builder.writeLine(formatRow('HORA:', timeStr, width));
  builder.writeLine(formatRow('CAJERO:', sale.userName.toUpperCase(), width));
  builder.writeLine(formatRow('METODO:', sale.paymentMethod.toUpperCase(), width));
  builder.writeLine(formatRow('ESTADO:', sale.status.toUpperCase(), width));
  builder.writeLine('='.repeat(width));

  builder.bold(true);
  if (size === '58mm') builder.writeLine(formatRow('CANT CONCEPTO', 'TOTAL', width));
  else builder.writeLine('CANT  PRODUCTO / CONCEPTO            TOTAL');
  builder.bold(false).writeLine('-'.repeat(width));

  sale.items.forEach((item) => {
    const totalItemPrice = (item.price * item.quantity).toFixed(2);
    const rightSide = `${currency}${totalItemPrice}`;
    if (size === '58mm') {
      builder.writeLine(formatRow(`${item.quantity}x ${item.productName}`, rightSide, width));
    } else {
      const leftSide = `${item.quantity.toString().padEnd(4)}  ${item.productName.substring(0, 26).padEnd(26)}`;
      builder.writeLine(formatRow(leftSide, rightSide, width));
    }
  });
  builder.writeLine('-'.repeat(width));

  builder.alignRight();
  builder.writeLine(formatRow('Subtotal:', `${currency}${sale.subtotal.toFixed(2)}`, width));
  if (sale.discountAmount > 0) {
    builder.writeLine(formatRow('Descuento:', `-${currency}${sale.discountAmount.toFixed(2)}`, width));
  }
  builder.writeLine(formatRow(`IVA (${sale.taxRate}%):`, `${currency}${sale.taxAmount.toFixed(2)}`, width));
  builder.bold(true).writeLine(formatRow('TOTAL COBRADO:', `${currency}${sale.total.toFixed(2)}`, width)).bold(false);
  builder.writeLine('='.repeat(width));

  builder.alignCenter().writeLine(businessSettings.ticketMessage).writeLine('');
  builder.bold(true).writeLine('TRANSACCION REGISTRADA').writeLine('GRACIAS POR SU COMPRA').bold(false);
  builder.feed(4).cut();

  return builder.getBuffer();
}

// ─── DETECCIÓN DE PLATAFORMA ─────────────────────────────────────────────
function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Conecta a una impresora Bluetooth térmica.
 * En APK Android usa el plugin nativo (@capacitor-community/bluetooth-le).
 * En navegador desktop usa Web Bluetooth.
 */
export async function connectBluetoothPrinter(): Promise<{
  device: any;
  characteristic: any;
}> {

  // ─── MODO NATIVO ANDROID ──────────────────────────────────────────────
  if (isNativePlatform()) {
    try {
      await BleClient.initialize({ androidNeverForLocation: true });

      const device = await BleClient.requestDevice({
        optionalServices: PRINTER_SERVICE_UUIDS,
        // En Android sin filtros, muestra todos los dispositivos BLE cercanos
      });

      await BleClient.connect(device.deviceId, (deviceId) => {
        console.warn('Impresora desconectada:', deviceId);
      });

      // Descubre servicios y characteristics writeables
      const services = await BleClient.getServices(device.deviceId);
      let writeServiceUuid: string | null = null;
      let writeCharUuid: string | null = null;
      let writeWithoutResponse = false;

      for (const svc of services) {
        for (const ch of svc.characteristics) {
          if (ch.properties?.write || ch.properties?.writeWithoutResponse) {
            writeServiceUuid = svc.uuid;
            writeCharUuid = ch.uuid;
            writeWithoutResponse = !!ch.properties?.writeWithoutResponse;
            break;
          }
        }
        if (writeCharUuid) break;
      }

      if (!writeCharUuid || !writeServiceUuid) {
        throw new Error('La impresora no expone ninguna característica de escritura BLE compatible.');
      }

      return {
        device: { ...device, _native: true },
        characteristic: {
          _native: true,
          deviceId: device.deviceId,
          service: writeServiceUuid,
          characteristic: writeCharUuid,
          writeWithoutResponse,
        }
      };
    } catch (e: any) {
      throw new Error(e?.message || 'No se pudo conectar a la impresora vía Bluetooth nativo.');
    }
  }

  // ─── MODO NAVEGADOR (Web Bluetooth) ──────────────────────────────────
  if (!(navigator as any).bluetooth) {
    throw new Error('Web Bluetooth no está soportado o no está habilitado en este navegador.');
  }

  const device = await (navigator as any).bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICE_UUIDS
  });

  const gattServer = await device.gatt?.connect();
  if (!gattServer) throw new Error('No se pudo establecer conexión con el servidor GATT.');

  const primaryServices = await gattServer.getPrimaryServices();
  let foundChar: any | null = null;
  for (const service of primaryServices) {
    const chars = await service.getCharacteristics().catch(() => []);
    for (const char of chars) {
      if (char.properties.write || char.properties.writeWithoutResponse) { foundChar = char; break; }
    }
    if (foundChar) break;
  }

  if (!foundChar) {
    const genericService = await gattServer.getPrimaryService(PRINTER_SERVICE_UUIDS[0]).catch(() => null);
    if (genericService) {
      const chars = await genericService.getCharacteristics();
      for (const char of chars) {
        if (char.properties.write || char.properties.writeWithoutResponse) { foundChar = char; break; }
      }
    }
  }
  if (!foundChar) throw new Error('No se encontró una característica de escritura compatible en la impresora.');

  return { device, characteristic: foundChar };
}

/**
 * Imprime los bytes ESC/POS a la impresora con chunking + backpressure.
 */
export async function printReceiptBytes(
  characteristic: any,
  bytes: Uint8Array
): Promise<void> {

  const chunkSize = 120;

  // ─── MODO NATIVO ──
  if (characteristic?._native) {
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.slice(i, i + chunkSize);
      const dv = numbersToDataView(Array.from(chunk));
      if (characteristic.writeWithoutResponse) {
        await BleClient.writeWithoutResponse(
          characteristic.deviceId,
          characteristic.service,
          characteristic.characteristic,
          dv
        );
      } else {
        await BleClient.write(
          characteristic.deviceId,
          characteristic.service,
          characteristic.characteristic,
          dv
        );
      }
      await new Promise((r) => setTimeout(r, 60));
    }
    return;
  }

  // ─── MODO NAVEGADOR ──
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize);
    if (characteristic.properties.writeWithoutResponse) {
      await characteristic.writeValueWithoutResponse(chunk);
    } else {
      await characteristic.writeValueWithResponse(chunk);
    }
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
}

/**
 * Desconecta la impresora (utilidad opcional).
 */
export async function disconnectBluetoothPrinter(device: any): Promise<void> {
  try {
    if (device?._native) {
      await BleClient.disconnect(device.deviceId);
    } else if (device?.gatt?.connected) {
      device.gatt.disconnect();
    }
  } catch (e) {
    console.warn('Error al desconectar:', e);
  }
}
