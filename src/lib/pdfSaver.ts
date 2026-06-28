/**
 * Luxury Lifestyle POS — Universal PDF Saver
 *
 * El problema en APK Android (Capacitor):
 *   jsPDF.save(name) internamente hace:
 *       URL.createObjectURL(blob)  +  <a download="..."> .click()
 *   En la WebView de Android, el atributo `download` no dispara
 *   diálogo de guardado y el blob URL queda en memoria sin escribirse
 *   en disco. Resultado: el usuario toca el botón y NO PASA NADA.
 *
 * Esta utilidad detecta la plataforma y:
 *   - En navegador / desktop  →  usa pdf.save(filename) clásico.
 *   - En APK Android (Capacitor) →
 *       1. Convierte el PDF a base64
 *       2. Escribe el archivo en Documents/ con @capacitor/filesystem
 *       3. Comparte / abre el archivo con @capacitor/share
 *       4. Devuelve la ruta para mostrar feedback al usuario
 *
 * Compatible con jsPDF 4.x y Capacitor 7/8.
 */

import type jsPDF from 'jspdf';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/* ─────────────────────────────────────────────────────────────
 * Resultado de la operación de guardado
 * ───────────────────────────────────────────────────────────── */
export interface SavePdfResult {
  /** true si el archivo fue entregado al usuario (descarga o share). */
  success: boolean;
  /** Plataforma usada: 'web' o 'android'. */
  platform: 'web' | 'android' | 'ios';
  /** Ruta absoluta del archivo (solo en nativo). */
  filePath?: string;
  /** URI compartible (solo en nativo). */
  fileUri?: string;
  /** Mensaje human-readable para mostrar al usuario. */
  message: string;
  /** Error en caso de fallo. */
  error?: Error;
}

/* ─────────────────────────────────────────────────────────────
 * Sanitiza el nombre de archivo: quita caracteres ilegales en
 * Android/Windows y garantiza extensión .pdf
 * ───────────────────────────────────────────────────────────── */
export function sanitizePdfFilename(filename: string): string {
  let clean = filename
    .replace(/[\\/:*?"<>|]/g, '_')   // ilegales en FS
    .replace(/\s+/g, '_')            // espacios → _
    .replace(/_+/g, '_')             // _ consecutivos
    .replace(/^_+|_+$/g, '')         // _ inicial/final
    .substring(0, 100);              // límite razonable
  if (!clean.toLowerCase().endsWith('.pdf')) clean += '.pdf';
  return clean || 'documento.pdf';
}

/* ─────────────────────────────────────────────────────────────
 * Detecta si estamos en una APK nativa Capacitor
 * ───────────────────────────────────────────────────────────── */
function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/* ─────────────────────────────────────────────────────────────
 * Extrae el cuerpo base64 de un dataURI tipo
 *  "data:application/pdf;filename=generated.pdf;base64,JVBE...."
 * ───────────────────────────────────────────────────────────── */
function dataUriToBase64(dataUri: string): string {
  const idx = dataUri.indexOf(';base64,');
  if (idx === -1) {
    throw new Error('jsPDF no devolvió un dataURI base64 válido.');
  }
  return dataUri.substring(idx + ';base64,'.length);
}

/* ─────────────────────────────────────────────────────────────
 * Función pública principal
 *
 * @param pdf       Instancia jsPDF lista (ya con páginas dibujadas)
 * @param filename  Nombre sugerido del archivo (con o sin .pdf)
 * @param opts.openAfterSave  Si true (default), abre el menú "Abrir/Compartir"
 *                            en APK. En navegador no aplica.
 * ───────────────────────────────────────────────────────────── */
export async function savePdfUniversal(
  pdf: jsPDF,
  filename: string,
  opts: { openAfterSave?: boolean; shareTitle?: string } = {}
): Promise<SavePdfResult> {

  const finalName = sanitizePdfFilename(filename);
  const openAfterSave = opts.openAfterSave !== false;

  /* ───────── MODO NAVEGADOR / DESKTOP ───────── */
  if (!isNative()) {
    try {
      pdf.save(finalName);
      return {
        success: true,
        platform: 'web',
        message: `Se inició la descarga de "${finalName}".`,
      };
    } catch (err: any) {
      return {
        success: false,
        platform: 'web',
        message: 'No se pudo iniciar la descarga del PDF en el navegador.',
        error: err,
      };
    }
  }

  /* ───────── MODO NATIVO (Android/iOS) ───────── */
  try {
    // 1) Generar base64 a partir del jsPDF
    //    jsPDF.output('datauristring') → "data:application/pdf;...;base64,XXXX"
    const dataUri = pdf.output('datauristring', { filename: finalName });
    const base64Data = dataUriToBase64(dataUri);

    // 2) Escribir el archivo. Documents es el directorio público adecuado.
    //    Si por alguna razón Documents no está disponible (algunos OEM),
    //    caemos a External (Android) o Data (iOS).
    let writeRes;
    try {
      writeRes = await Filesystem.writeFile({
        path: finalName,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
    } catch (innerErr) {
      // Fallback: External en Android
      writeRes = await Filesystem.writeFile({
        path: finalName,
        data: base64Data,
        directory: Directory.External,
        recursive: true,
      });
    }

    // 3) Resolver URI compartible
    let shareableUri: string | undefined;
    try {
      const uriRes = await Filesystem.getUri({
        path: finalName,
        directory: Directory.Documents,
      });
      shareableUri = uriRes.uri;
    } catch {
      try {
        const uriRes = await Filesystem.getUri({
          path: finalName,
          directory: Directory.External,
        });
        shareableUri = uriRes.uri;
      } catch {
        shareableUri = writeRes?.uri;
      }
    }

    // 4) Abrir/compartir si corresponde
    if (openAfterSave && shareableUri) {
      try {
        await Share.share({
          title: opts.shareTitle || 'Documento PDF',
          text: `Compartir / Abrir ${finalName}`,
          url: shareableUri,
          dialogTitle: 'Abrir o compartir PDF',
        });
      } catch (shareErr) {
        // No es crítico — el archivo ya se guardó.
        // En algunos dispositivos sin app de PDF, Share lanza.
        // Continuamos como éxito.
        console.warn('No se pudo abrir el menú compartir:', shareErr);
      }
    }

    const platform: 'android' | 'ios' =
      Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';

    return {
      success: true,
      platform,
      filePath: writeRes?.uri,
      fileUri: shareableUri,
      message:
        platform === 'ios'
          ? `PDF guardado en Archivos: ${finalName}`
          : `PDF guardado en Documentos: ${finalName}`,
    };
  } catch (err: any) {
    return {
      success: false,
      platform: isNative()
        ? (Capacitor.getPlatform() === 'ios' ? 'ios' : 'android')
        : 'web',
      message:
        'No se pudo guardar el PDF en el dispositivo. ' +
        'Verifica que la app tenga permiso de almacenamiento.',
      error: err,
    };
  }
}

/* ─────────────────────────────────────────────────────────────
 * Versión "fire-and-forget" con feedback de UI automático.
 * Útil cuando solo quieres llamar y mostrar un alert/toast.
 * ───────────────────────────────────────────────────────────── */
export async function savePdfWithFeedback(
  pdf: jsPDF,
  filename: string,
  opts: { openAfterSave?: boolean; shareTitle?: string } = {}
): Promise<void> {
  const result = await savePdfUniversal(pdf, filename, opts);
  if (typeof window !== 'undefined') {
    if (result.success) {
      // En APK conviene siempre informar, porque la descarga es silenciosa.
      if (result.platform !== 'web') {
        // Usamos alert simple para no acoplar a un sistema de toast específico.
        try { window.alert(result.message); } catch { /* noop */ }
      }
    } else {
      try {
        window.alert(
          (result.message || 'No se pudo guardar el PDF.') +
            (result.error?.message ? `\n\nDetalle: ${result.error.message}` : '')
        );
      } catch { /* noop */ }
      console.error('[pdfSaver]', result.error);
    }
  }
}
