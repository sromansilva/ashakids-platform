import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { vi, it, expect } from 'vitest';
import { renderRoute } from './helpers';

it('sends a file without text and clears it only after server confirmation', async () => {
  const saved = { id_mensaje: 11, id_conversacion: 12, id_usuario_emisor: 1, texto_mensaje: null, fecha_envio: message.fecha_envio,
    adjuntos: [{ id_adjunto: 8, nombre_archivo: 'nota.txt', mime_type: 'text/plain', tamano_bytes: 4, duracion_segundos: null }] };
  let uploaded: RequestInit | undefined;
  api((path, method, init) => {
    if (path.endsWith('/mensajes/adjunto') && method === 'POST') { uploaded = init; return response(saved, 201); }
    if (path.endsWith('/mensajes') && uploaded) return response({ items: [message, saved], next_before_id: null });
  });
  renderRoute('/padre/mensajes', 'PADRE'); await open();
  const input = document.getElementById('attachment-12')!;
  fireEvent.change(input, { target: { files: [new File(['Nota'], 'nota.txt', { type: 'text/plain' })] } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  await screen.findByText('Mensaje guardado en el servidor.');
  expect(uploaded?.body).toBeInstanceOf(FormData);
  expect((uploaded?.body as FormData).get('archivo')).toBeInstanceOf(File);
  expect(new Headers(uploaded?.headers).has('Content-Type')).toBe(false);
  expect(screen.queryByRole('button', { name: 'Quitar archivo' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Descargar archivo nota.txt (mensaje)' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Descargar archivo nota.txt (archivos compartidos)' })).toBeInTheDocument();
});

it('retains file and upload key after a network error and rejects oversized selection', async () => {
  const keys: FormDataEntryValue[] = [];
  api((path, method, init) => {
    if (path.endsWith('/mensajes/adjunto') && method === 'POST') { keys.push((init.body as FormData).get('clave_envio')!); return response({ detail: 'No se confirmó el envío' }, 503); }
  });
  renderRoute('/padre/mensajes', 'PADRE'); await open();
  fireEvent.change(document.getElementById('attachment-12')!, { target: { files: [new File(['Nota'], 'nota.txt')] } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' })); await screen.findByRole('alert');
  expect(screen.getByText('nota.txt')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  await waitFor(() => expect(keys).toHaveLength(2)); expect(keys[0]).toBe(keys[1]);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Quitar archivo' })).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button', { name: 'Quitar archivo' }));
  fireEvent.change(document.getElementById('attachment-12')!, { target: { files: [new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.txt')] } });
  expect(screen.getByText('Selecciona un archivo no vacío de hasta 10 MB.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();
});

it('keeps an attachment draft and its retry key when switching conversations', async () => {
  const keys: FormDataEntryValue[] = [];
  api((path, method, init) => {
    if (path === '/conversaciones' && method === 'GET') return response({ items: [conversation, secondConversation], next_before_id: null });
    if (path === '/conversaciones/13') return response(secondConversation);
    if (path === '/conversaciones/13/mensajes') return response({ items: [], next_before_id: null });
    if (path.endsWith('/mensajes/adjunto') && method === 'POST') {
      keys.push((init.body as FormData).get('clave_envio')!);
      return response({ detail: 'No se confirmó el envío' }, 503);
    }
  });

  renderRoute('/padre/mensajes', 'PADRE');
  const input = await open();
  fireEvent.change(document.getElementById('attachment-12')!, {
    target: { files: [new File(['Nota'], 'nota.txt', { type: 'text/plain' })] },
  });
  fireEvent.change(input, { target: { value: 'Texto con adjunto' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  await screen.findByRole('alert');
  expect(screen.getByText('nota.txt')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Profesional alternativo Asignación activa$/ }));
  const otherInput = await screen.findByLabelText('Escribir mensaje');
  await waitFor(() => expect(otherInput).not.toBeDisabled());
  expect(screen.queryByText('nota.txt')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Profesional sintético Asignación activa$/ }));
  const restoredInput = await screen.findByLabelText('Escribir mensaje');
  await waitFor(() => expect(restoredInput).not.toBeDisabled());
  expect(restoredInput).toHaveValue('Texto con adjunto');
  expect(screen.getByText('nota.txt')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  await waitFor(() => expect(keys).toHaveLength(2));
  expect(keys[0]).toBe(keys[1]);
});
const contact = { id_tutor: 3, id_terapeuta: 4, tutor_nombre: 'Familia sintética', terapeuta_nombre: 'Profesional sintético' };
const conversation = { ...contact, id_conversacion: 12, estado: 'ACTIVA', ultima_actividad: '2026-10-09T15:00:00Z', puede_enviar: true, id_usuario_tutor: 1, id_usuario_terapeuta: 2 };
const secondConversation = { ...conversation, id_conversacion: 13, terapeuta_nombre: 'Profesional alternativo' };
const message = { id_mensaje: 10, id_conversacion: 12, id_usuario_emisor: 2, texto_mensaje: 'Mensaje persistente del profesional', fecha_envio: '2026-10-09T15:00:00Z' };
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'X-Total-Count': '1' } });
function api(overrides?: (path: string, method: string, init: RequestInit) => Response | Promise<Response> | undefined) {
  return vi.mocked(fetch).mockImplementation(async (input, init = {}) => {
    const path = new URL(String(input)).pathname.replace('/api/v1', '');
    const custom = overrides?.(path, init.method ?? 'GET', init); if (custom) return custom;
    if (path === '/conversaciones/contactos') return response([contact]);
    if (path === '/conversaciones' && init.method === 'POST') return response(conversation);
    if (path === '/conversaciones') return response({ items: [conversation], next_before_id: null });
    if (path === '/conversaciones/12') return response(conversation);
    if (path === '/conversaciones/12/mensajes') return response({ items: [message], next_before_id: null });
    return response([]);
  });
}
async function open() {
  fireEvent.click(await screen.findByRole('button', { name: /Profesional sintético Asignación activa$/ }));
  const input = await screen.findByLabelText('Escribir mensaje');
  await waitFor(() => expect(input).not.toBeDisabled());
  return input;
}

it('reads persisted family messages without invented names, calls or replies', async () => {
  api(); renderRoute('/padre/mensajes', 'PADRE'); await open();
  expect(await screen.findByText(message.texto_mensaje)).toBeInTheDocument();
  expect(screen.getByText('Los mensajes y adjuntos se eliminan tras 30 días.')).toBeInTheDocument();
  expect(screen.queryByText('Laura Gómez')).not.toBeInTheDocument();
  expect(screen.queryByText(/En línea|Llamando/)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Adjuntar archivo' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: /llamar/i })).not.toBeInTheDocument();
});

it('explains an empty assignment list without fallback chats', async () => {
  api(path => path === '/conversaciones/contactos' ? response([]) : path === '/conversaciones' ? response({ items: [], next_before_id: null }) : undefined);
  renderRoute('/padre/mensajes', 'PADRE');
  expect(await screen.findByText('No hay asignaciones activas disponibles para iniciar una conversación.')).toBeInTheDocument();
  expect(screen.getByText('Todavía no tienes conversaciones.')).toBeInTheDocument();
  expect(screen.queryByLabelText('Escribir mensaje')).not.toBeInTheDocument();
});

it('distinguishes empty available contacts when conversations already exist', async () => {
  api(path => path === '/conversaciones/contactos' ? response([]) : undefined);
  renderRoute('/padre/mensajes', 'PADRE');
  expect(await screen.findByText('No hay otras asignaciones activas disponibles para iniciar una conversación.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Profesional sintético/ })).toBeInTheDocument();
});

it('explains when a conversation search has no matches and restores focus when cleared', async () => {
  api(); renderRoute('/padre/mensajes', 'PADRE');
  const search = screen.getByRole('textbox', { name: 'Buscar una conversación' });
  fireEvent.change(search, { target: { value: 'no existe' } });
  expect(await screen.findByRole('status')).toHaveTextContent('No encontramos conversaciones para “no existe”.');
  fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
  expect(search).toHaveValue('');
  await waitFor(() => expect(document.activeElement).toBe(search));
  expect(screen.getByRole('button', { name: /Profesional sintético Asignación activa$/ })).toBeInTheDocument();
});

it('opens only a server-supplied contact with participant ids', async () => {
  const requests=api((path, method) => path === '/conversaciones' && method === 'GET' ? response({ items: [], next_before_id: null }) : undefined);
  renderRoute('/padre/mensajes', 'PADRE');
  fireEvent.click(await screen.findByRole('button', { name: /Profesional sintético Abrir conversación$/ }));
  await screen.findByText(message.texto_mensaje);
  const post=requests.mock.calls.find(([,init]) => init?.method==='POST');
  expect(JSON.parse(String(post?.[1]?.body))).toEqual({ id_tutor: 3, id_terapeuta: 4 });
});

it('waits for server confirmation and prevents duplicate simultaneous submissions', async () => {
  let finish!: (r: Response) => void;
  const requests=api((path,method) => path.endsWith('/mensajes') && method==='POST' ? new Promise(resolve => { finish=resolve; }) : undefined);
  renderRoute('/padre/mensajes', 'PADRE'); const input=await open();
  fireEvent.change(input,{target:{value:'Borrador sin confirmar'}}); fireEvent.click(screen.getByRole('button',{name:'Enviar mensaje'}));
  await screen.findByRole('button',{name:'Guardando mensaje'});
  expect(screen.queryByText('Mensaje guardado en el servidor.')).not.toBeInTheDocument();
  expect(screen.queryByText('Borrador sin confirmar',{selector:'p'})).not.toBeInTheDocument();
  fireEvent.submit(input.closest('form')!);
  expect(requests.mock.calls.filter(([,init])=>init?.method==='POST')).toHaveLength(1);
  finish(response({...message, id_mensaje:11, id_usuario_emisor:1, texto_mensaje:'Borrador sin confirmar'},201));
  await screen.findByText('Mensaje guardado en el servidor.');
  expect(input).toHaveValue('');
});

it('keeps the draft on 503 without a fake message or automatic retry', async () => {
  const requests=api((path,method)=>path.endsWith('/mensajes')&&method==='POST'?response({detail:'Base no disponible'},503):undefined);
  renderRoute('/padre/mensajes','PADRE'); const input=await open();
  fireEvent.change(input,{target:{value:'Conservar este texto'}});fireEvent.click(screen.getByRole('button',{name:'Enviar mensaje'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Base no disponible');
  expect(input).toHaveValue('Conservar este texto');expect(screen.queryByText('Mensaje guardado en el servidor.')).not.toBeInTheDocument();
  expect(requests.mock.calls.filter(([,init])=>init?.method==='POST')).toHaveLength(1);
});

it('describes uncertain delivery honestly after network failure', async () => {
  api((path,method)=>path.endsWith('/mensajes')&&method==='POST'?Promise.reject(new TypeError('Offline')):undefined);
  renderRoute('/padre/mensajes','PADRE');const input=await open();
  fireEvent.change(input,{target:{value:'Entrega incierta'}});fireEvent.click(screen.getByRole('button',{name:'Enviar mensaje'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('No se confirmó el envío');expect(input).toHaveValue('Entrega incierta');
  expect(screen.queryByText('Tus cambios no se han guardado.')).not.toBeInTheDocument();
});

it('shows inactive-assignment history in read-only mode', async () => {
  api(path=>path==='/conversaciones/12'?response({...conversation,puede_enviar:false}):undefined);
  renderRoute('/padre/mensajes','PADRE');fireEvent.click(await screen.findByRole('button',{name:/Profesional sintético Asignación activa$/}));
  expect(await screen.findByText(message.texto_mensaje)).toBeInTheDocument();
  expect(screen.getByLabelText('Escribir mensaje')).toBeDisabled();expect(screen.getByRole('button',{name:'Enviar mensaje'})).toBeDisabled();
});

it('hides cached messages when an update loses access', async () => {
  let revoked=false;api(path=>revoked&&path.startsWith('/conversaciones/12')?response({detail:'Conversación no encontrada.'},404):undefined);
  renderRoute('/padre/mensajes','PADRE');await open();await screen.findByText(message.texto_mensaje);
  revoked=true;fireEvent.click(screen.getByRole('button',{name:'Actualizar'}));
  await screen.findByRole('alert');expect(screen.queryByText(message.texto_mensaje)).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Enviar mensaje'})).toBeDisabled();
});

it('loads older pages with the server cursor and deduplicates rows', async () => {
  api(path=>path.endsWith('/mensajes')?response({items:[message],next_before_id:10}):undefined);
  renderRoute('/padre/mensajes','PADRE');await open();
  vi.mocked(fetch).mockImplementation(async input=>{
    const url=new URL(String(input));
    if(url.pathname.endsWith('/mensajes')) return response({items:[{...message,id_mensaje:9,texto_mensaje:'Mensaje anterior'},message],next_before_id:null});
    return response(conversation);
  });
  fireEvent.click(screen.getByRole('button',{name:'Cargar mensajes anteriores'}));
  await screen.findByText('Mensaje anterior');expect(screen.getAllByText(message.texto_mensaje)).toHaveLength(1);
  expect(vi.mocked(fetch).mock.calls.some(([input])=>String(input).includes('before_id=10'))).toBe(true);
});

it('preserves separate drafts while switching conversation ids', async () => {
  const other={...conversation,id_conversacion:13,terapeuta_nombre:'Otro profesional'};
  api(path=>path==='/conversaciones'?response({items:[conversation,other],next_before_id:null}):path==='/conversaciones/13'?response(other):path==='/conversaciones/13/mensajes'?response({items:[],next_before_id:null}):undefined);
  renderRoute('/padre/mensajes','PADRE');const input=await open();fireEvent.change(input,{target:{value:'Borrador uno'}});
  fireEvent.click(screen.getByRole('button',{name:/Otro profesional Asignación activa$/}));
  const otherInput=await screen.findByLabelText('Escribir mensaje');await waitFor(()=>expect(otherInput).not.toBeDisabled());expect(otherInput).toHaveValue('');
  fireEvent.change(otherInput,{target:{value:'Borrador dos'}});fireEvent.click(screen.getByRole('button',{name:/Profesional sintético Asignación activa$/}));
  expect(await screen.findByLabelText('Escribir mensaje')).toHaveValue('Borrador uno');
});

it('renders message markup literally without injecting images', async () => {
  const text='<img src="https://invalid.example" onerror="alert(1)"> Niño 🎈';
  api(path=>path.endsWith('/mensajes')?response({items:[{...message,texto_mensaje:text}],next_before_id:null}):undefined);
  const view=renderRoute('/padre/mensajes','PADRE');await open();expect(await screen.findByText(text)).toBeInTheDocument();
  expect(view.container.querySelector('img[src="https://invalid.example"]')).toBeNull();
});

it('does not invent a name for a removed historical sender', async () => {
  api(path=>path.endsWith('/mensajes')?response({items:[{...message,id_usuario_emisor:null}],next_before_id:null}):undefined);
  renderRoute('/padre/mensajes','PADRE');await open();
  const history = await screen.findByRole('list',{name:'Mensajes guardados'});
  expect(within(history).getByText(message.texto_mensaje)).toBeInTheDocument();
  expect(within(history).queryByText(/Profesional sintético|Familia sintética|Emisor anterior/)).not.toBeInTheDocument();
});

it('removed administrator messaging route shows not found without private chats', async () => {
  const requests=api();renderRoute('/admin/mensajes','ADMIN');await screen.findByRole('heading', {name:'Página no encontrada'});
  expect(screen.queryByText('342')).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Nueva campaña'})).not.toBeInTheDocument();
  expect(requests.mock.calls.some(([input])=>String(input).includes('/conversaciones'))).toBe(false);
});

it('therapist opens the family conversation with the same service', async () => {
  api(path=>path==='/conversaciones'?response({items:[conversation],next_before_id:null}):undefined);
  renderRoute('/terapeuta/mensajes','TERAPEUTA');fireEvent.click(await screen.findByRole('button',{name:/Familia sintética Asignación activa$/}));
  expect(await screen.findByText(message.texto_mensaje)).toBeInTheDocument();
});

it('does not clear a draft or claim success for an invalid successful response', async () => {
  api((path,method)=>path.endsWith('/mensajes')&&method==='POST'?response('<html>Gateway</html>'):undefined);
  renderRoute('/padre/mensajes','PADRE');const input=await open();
  fireEvent.change(input,{target:{value:'Texto por confirmar'}});fireEvent.click(screen.getByRole('button',{name:'Enviar mensaje'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('no confirmó un mensaje guardado válido');
  expect(input).toHaveValue('Texto por confirmar');expect(screen.queryByText('Mensaje guardado en el servidor.')).not.toBeInTheDocument();
});

it('rejects an open response for a different participant pair', async () => {
  api((path,method)=>path==='/conversaciones' ? method==='POST' ? response({...conversation,id_tutor:99}) : response({items:[],next_before_id:null}) : undefined);
  renderRoute('/padre/mensajes','PADRE');fireEvent.click(await screen.findByRole('button',{name:/Profesional sintético Abrir conversación$/}));
  expect(await screen.findByRole('alert')).toHaveTextContent('no confirmó una conversación válida');
  expect(screen.queryByLabelText('Escribir mensaje')).not.toBeInTheDocument();
});

it('does not reuse therapist contacts from another identity in the query cache', async () => {
  let currentAccount: 'A' | 'B' = 'A';
  const therapistAContact = {
    ...contact,
    id_tutor: 31,
    id_terapeuta: 41,
    tutor_nombre: 'Familia de terapeuta A',
    terapeuta_nombre: 'Terapeuta A',
  };
  const therapistBContact = {
    ...contact,
    id_tutor: 32,
    id_terapeuta: 42,
    tutor_nombre: 'Familia de terapeuta B',
    terapeuta_nombre: 'Terapeuta B',
  };
  const therapistAConversation = {
    ...conversation,
    ...therapistAContact,
    id_conversacion: 121,
    id_usuario_terapeuta: 101,
  };
  const therapistBConversation = {
    ...conversation,
    ...therapistBContact,
    id_conversacion: 122,
    id_usuario_terapeuta: 202,
  };
  const requests = api((path, method) => {
    if (path === '/conversaciones/contactos') {
      return response([currentAccount === 'A' ? therapistAContact : therapistBContact]);
    }
    if (path === '/conversaciones' && method === 'GET') {
      return response({
        items: [currentAccount === 'A' ? therapistAConversation : therapistBConversation],
        next_before_id: null,
      });
    }
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const firstSession = renderRoute('/terapeuta/mensajes', 'TERAPEUTA', false, 101, queryClient);
  expect(await screen.findByRole('button', { name: /Familia de terapeuta A Asignación activa$/ })).toBeInTheDocument();
  firstSession.unmount();

  currentAccount = 'B';
  renderRoute('/terapeuta/mensajes', 'TERAPEUTA', false, 202, queryClient);
  expect(await screen.findByRole('button', { name: /Familia de terapeuta B Asignación activa$/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Familia de terapeuta A Asignación activa$/ })).not.toBeInTheDocument();
  expect(requests.mock.calls.filter(([input]) => String(input).includes('/conversaciones/contactos'))).toHaveLength(2);
});

it('manages focus and Escape/close semantics for the attachment dialog', async () => {
  api();
  renderRoute('/padre/mensajes', 'PADRE');
  await open();

  const trigger = screen.getByRole('button', { name: 'Adjuntar archivo' });
  expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');

  fireEvent.click(trigger);
  const dialog = screen.getByRole('dialog', { name: 'Compartir un archivo' });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const closeBtn = within(dialog).getByRole('button', { name: 'Cerrar adjuntos' });
  const cancelBtn = within(dialog).getByRole('button', { name: 'Cancelar' });
  expect(within(dialog).getByRole('button', { name: 'Usar archivo' })).toBeDisabled();
  expect(document.activeElement).toBe(closeBtn);

  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
  expect(document.activeElement).toBe(cancelBtn);

  fireEvent.keyDown(document, { key: 'Tab' });
  expect(document.activeElement).toBe(closeBtn);

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Compartir un archivo' })).not.toBeInTheDocument();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(document.activeElement).toBe(trigger);

  fireEvent.click(trigger);
  const reopenedDialog = screen.getByRole('dialog', { name: 'Compartir un archivo' });
  expect(reopenedDialog.contains(document.activeElement)).toBe(true);
  fireEvent.click(within(reopenedDialog).getByRole('button', { name: 'Cerrar adjuntos' }));
  expect(screen.queryByRole('dialog', { name: 'Compartir un archivo' })).not.toBeInTheDocument();
  expect(document.activeElement).toBe(trigger);
});

it('manages accessible dialog semantics, focus trap, Escape and backdrop close for the mobile details drawer', async () => {
  api();
  renderRoute('/padre/mensajes', 'PADRE');
  await open();

  expect(screen.getByRole('complementary', { name: 'Detalles de la conversación' })).toBeInTheDocument();

  const trigger = screen.getByRole('button', { name: 'Detalles' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');

  trigger.focus();
  fireEvent.click(trigger);

  const dialog = screen.getByRole('dialog', { name: 'Detalles de la conversación' });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(trigger).toHaveAttribute('aria-expanded', 'true');

  const closeBtn = within(dialog).getByRole('button', { name: 'Cerrar detalles' });
  expect(document.activeElement).toBe(closeBtn);

  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
  expect(dialog.contains(document.activeElement)).toBe(true);

  fireEvent.keyDown(document, { key: 'Tab' });
  expect(document.activeElement).toBe(closeBtn);

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Detalles de la conversación' })).not.toBeInTheDocument();
  expect(screen.getByRole('complementary', { name: 'Detalles de la conversación' })).toBeInTheDocument();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(document.activeElement).toBe(trigger);

  fireEvent.click(trigger);
  expect(screen.getByRole('dialog', { name: 'Detalles de la conversación' })).toBeInTheDocument();
  const backdrop = screen.getAllByRole('button', { name: 'Cerrar detalles' }).find(btn => !dialog.contains(btn))!;
  fireEvent.click(backdrop);
  expect(screen.queryByRole('dialog', { name: 'Detalles de la conversación' })).not.toBeInTheDocument();
  expect(document.activeElement).toBe(trigger);
});
