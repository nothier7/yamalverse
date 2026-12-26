import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { track } from '../lib/engagement';
import type { SiteLanguage } from '../lib/siteLanguages';

const labels = {
  en: {
    dialog: 'Chart preview', preview: 'Image preview', close: 'Close preview',
    save: 'Save PNG', share: 'Share', copy: 'Copy image', copied: 'Image copied',
    failed: 'Unable to render image. Reopen to retry.', unavailable: 'Sharing unavailable. Use Save PNG.',
  },
  es: {
    dialog: 'Vista previa del gráfico', preview: 'Vista previa de la imagen', close: 'Cerrar vista previa',
    save: 'Guardar PNG', share: 'Compartir', copy: 'Copiar imagen', copied: 'Imagen copiada',
    failed: 'No se ha podido generar la imagen. Vuelve a abrir la vista previa.',
    unavailable: 'No se ha podido compartir. Usa «Guardar PNG».',
  },
  fr: {
    dialog: 'Aperçu du graphique', preview: 'Aperçu de l’image', close: 'Fermer l’aperçu',
    save: 'Enregistrer le PNG', share: 'Partager', copy: 'Copier l’image', copied: 'Image copiée',
    failed: 'Impossible de générer l’image. Rouvrez l’aperçu pour réessayer.',
    unavailable: 'Partage indisponible. Utilisez « Enregistrer le PNG ».',
  },
  pt: {
    dialog: 'Prévia do gráfico', preview: 'Prévia da imagem', close: 'Fechar prévia',
    save: 'Salvar PNG', share: 'Compartilhar', copy: 'Copiar imagem', copied: 'Imagem copiada',
    failed: 'Não foi possível gerar a imagem. Abra a prévia novamente para tentar de novo.',
    unavailable: 'Não foi possível compartilhar. Use “Salvar PNG”.',
  },
  ca: {
    dialog: 'Vista prèvia del gràfic', preview: 'Vista prèvia de la imatge', close: 'Tanca la vista prèvia',
    save: 'Desa el PNG', share: 'Comparteix', copy: 'Copia la imatge', copied: 'Imatge copiada',
    failed: 'No s’ha pogut generar la imatge. Torna a obrir la vista prèvia.',
    unavailable: 'No s’ha pogut compartir. Fes servir «Desa el PNG».',
  },
};

async function png(svg: SVGSVGElement) {
  const markup = new XMLSerializer().serializeToString(svg);
  const src = URL.createObjectURL(new Blob([markup], {type:'image/svg+xml;charset=utf-8'}));
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1440;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Canvas unavailable');
    ctx.drawImage(image, 0, 0, 1440, 1440);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG failed')), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(src);
  }
}

export default function ShareChartDialog({filename, title, text, close, children, locale='en'}: {
  locale?: SiteLanguage;
  filename: string; title: string; text: string; close: () => void; children: React.ReactNode;
}) {
  const t = labels[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener = document.activeElement;
    element.showModal();
    track('preview');
    return () => {
      element.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
  }, []);

  const [image,setImage] = useState<File>();
  const [message,setMessage] = useState('');
  useEffect(() => {
    let active = true;
    if (svg.current) png(svg.current).then(blob => {
      if (active) setImage(new File([blob],filename,{type:'image/png'}));
    }).catch(()=> { if (active) setMessage(t.failed); });
    return () => { active = false; };
  },[filename,t.failed]);

  function save() {
    if (!image) return;
    const url = URL.createObjectURL(image);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    track('download');
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function share() {
    if (!image) return;
    const files = [image];
    try {
      if (navigator.canShare?.({files})) {
        await navigator.share({files, title, text});
        track('share');
      } else {
        await navigator.clipboard.write([new ClipboardItem({'image/png':image})]);
        track('copy_image');
        setMessage(t.copied);
      }
    } catch(error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage(t.unavailable);
    }
  }

  return <dialog ref={dialog} onCancel={close} aria-label={t.dialog}
    className="m-auto max-h-[94dvh] w-[min(94vw,75vh,640px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#131c3d] p-3 text-white backdrop:bg-black/75">
    <header className="mb-3 flex items-center justify-between px-1">
      <h2 className="font-semibold">{t.preview}</h2>
      <button type="button" aria-label={t.close} className="grid size-11 place-items-center rounded-md hover:bg-white/10" onClick={close}><X size={20}/></button>
    </header>
    <svg ref={svg} width="720" height="720" viewBox="0 0 720 720"
      className="h-auto w-full" fontFamily="system-ui, sans-serif" fill="#fff" role="img" aria-label={title}>
      {children}
    </svg>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-slate-300" role="status">{message || '1440 × 1440'}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={share} disabled={!image}
          className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold disabled:opacity-60">
          <Share2 size={16}/>{image && navigator.canShare?.({files:[image]})?t.share:t.copy}
        </button>
        <button type="button" onClick={save} disabled={!image}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold disabled:opacity-60">
          <Download size={16}/>{t.save}
        </button>
      </div>
    </div>
  </dialog>;
}
