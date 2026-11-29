\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() NOT IN ('ashakids_rediseno', 'ashakids_rediseno_check') OR inet_server_addr() NOT IN ('127.0.0.1'::inet, '::1'::inet) THEN
    RAISE EXCEPTION 'La semilla solo puede ejecutarse en una base local de rediseño autorizada';
  END IF;
END $$;
DELETE FROM public.suscripciones_boletin;
DELETE FROM public.sesiones_autenticacion;
UPDATE public.pacientes SET nombres_paciente = CASE id_paciente WHEN 2 THEN 'Nico' WHEN 3 THEN 'Lia' END,
  apellidos_paciente = CASE id_paciente WHEN 2 THEN 'Prueba' WHEN 3 THEN 'Demo' END,
  fecha_nacimiento = CASE id_paciente WHEN 2 THEN CURRENT_DATE - INTERVAL '6 years' WHEN 3 THEN CURRENT_DATE - INTERVAL '8 years' END WHERE id_paciente IN (2,3);

-- Contraseña exclusiva de demostración: DemoLocal2026!; hash Argon2id generado localmente.
UPDATE public.usuarios SET password_hash = '$argon2id$v=19$m=19456,t=2,p=1$XrvUPufl0qsSLDbs82Wg0w$d+AzBFsqY7ksl0lIbxzKdi8GEY/nLq5qPFC0Rdo4aLE', password_change_required=false WHERE id_usuario IN (1,2,3);
INSERT INTO usuarios (id_usuario,nombres,apellidos,codigo_usuario,email,password_hash) VALUES
 (100,'Soporte','Demo','S00001','soporte.demo@ashakids.test','$argon2id$v=19$m=19456,t=2,p=1$XrvUPufl0qsSLDbs82Wg0w$d+AzBFsqY7ksl0lIbxzKdi8GEY/nLq5qPFC0Rdo4aLE'),
 (101,'Terapeuta','Sin Datos','T00002','vacio.demo@ashakids.test','$argon2id$v=19$m=19456,t=2,p=1$XrvUPufl0qsSLDbs82Wg0w$d+AzBFsqY7ksl0lIbxzKdi8GEY/nLq5qPFC0Rdo4aLE');
INSERT INTO usuario_roles (id_usuario,id_rol) SELECT 100,id_rol FROM roles WHERE nombre_rol='SOPORTE_TECNICO';
INSERT INTO usuario_roles (id_usuario,id_rol) SELECT 101,id_rol FROM roles WHERE nombre_rol='TERAPEUTA';
INSERT INTO terapeutas (id_terapeuta,id_usuario,especialidad,idiomas) VALUES (100,101,'Terapia de demostracion','Español');

INSERT INTO pacientes (id_paciente,id_tutor,nombres_paciente,apellidos_paciente,fecha_nacimiento,sexo) VALUES
 (100,1,'Solana','Ejemplo',CURRENT_DATE - INTERVAL '6 years','F'),
 (101,1,'Teodoro','Muestra',CURRENT_DATE - INTERVAL '7 years','M'),
 (102,1,'Lunara','Ficticia',CURRENT_DATE - INTERVAL '8 years','F'),
 (103,1,'Maximo','Ensayo',CURRENT_DATE - INTERVAL '5 years','M'),
 (104,1,'Adelia','Inventada',CURRENT_DATE - INTERVAL '9 years','F'),
 (105,1,'Kairo','Demo',CURRENT_DATE - INTERVAL '3 years','M');
INSERT INTO expedientes (id_expediente,id_paciente,historial_clinico,diagnostico_inicial)
SELECT 100+n,100+n,'Registro ficticio para diseño','Ejemplo de seguimiento' FROM generate_series(0,4) n;
INSERT INTO tratamientos (id_tratamiento,id_expediente,id_terapeuta,nombre_tratamiento,descripcion,estado_tratamiento,fecha_inicio,fecha_fin,area,mundos_asignados)
SELECT 100+n,100+n,1,'Plan ficticio ' || (n+1),'Contenido de demostracion',
 CASE WHEN n=3 THEN 'ALTA' WHEN n=4 THEN 'ABANDONO' ELSE 'ACTIVO' END,
 CURRENT_DATE-30,CASE WHEN n>=3 THEN CURRENT_DATE-2 ELSE NULL END,'HABLA','["HABLA"]'::jsonb FROM generate_series(0,4) n;

-- El volcado contiene dos citas antiguas de prueba fuera del horario. Se sustituyen.
DELETE FROM reservas WHERE id_reserva IN (7,9);
CREATE TEMP TABLE agenda_demo ON COMMIT DROP AS
WITH dias AS (
 SELECT w, d, date_trunc('week',CURRENT_DATE)::date + w*7 + d AS fecha
 FROM generate_series(-1,1) w CROSS JOIN generate_series(0,4) d
 WHERE NOT (w=1 AND d=4) -- viernes próximo libre
), franjas AS (
 SELECT dias.*, slot,
   fecha + time '08:00' + slot * interval '40 minutes' AS inicio
 FROM dias CROSS JOIN generate_series(0,12) slot
 WHERE (d=0 AND slot IN (8,10,12)) -- lunes: libre de 08 a 12 para bloqueo
    OR (d=1 AND slot IN (0,2,8,12)) -- martes: 10:40 libre para bloqueo
    OR (d=2 AND slot IN (0,2,4,8,12))
    OR (d=3 AND slot IN (1,3,5,9))
    OR (d=4 AND slot IN (0,4,10))
)
SELECT row_number() OVER (ORDER BY inicio)::integer AS n, w,d,slot,inicio FROM franjas;

INSERT INTO reservas (id_reserva,id_paciente,id_terapeuta,id_tratamiento,fecha_hora_inicio,fecha_hora_fin,modalidad,localizacion,estado_reserva,tipo_cita)
SELECT 200+n, (ARRAY[2,3,100,101,102])[1+(n-1)%5], 1,
 (ARRAY[1,2,100,101,102])[1+(n-1)%5], inicio, inicio+interval '40 minutes',
 CASE WHEN n%2=0 THEN 'PRESENCIAL' ELSE 'ONLINE' END,
 CASE WHEN n%2=0 THEN 'Consultorio de ejemplo' ELSE NULL END,
 CASE WHEN w=-1 AND n=2 THEN 'CANCELADA'
      WHEN inicio+interval '40 minutes' <= now() THEN 'COMPLETADA'
      WHEN inicio > now() AND n%11=0 THEN 'PENDIENTE' ELSE 'CONFIRMADA' END, 'TERAPIA'
FROM agenda_demo;
-- Paciente sin expediente ni plan: cita introductoria en un hueco no utilizado.
INSERT INTO reservas (id_reserva,id_paciente,id_terapeuta,id_tratamiento,fecha_hora_inicio,fecha_hora_fin,modalidad,estado_reserva,tipo_cita)
SELECT 300,105,1,NULL,fecha+time '12:00',fecha+time '12:40','ONLINE','CONFIRMADA','INTRODUCTORIA'
FROM (SELECT date_trunc('week',CURRENT_DATE)::date+8 AS fecha) q;
INSERT INTO bloqueos_agenda (id_terapeuta,inicio,fin) VALUES
 -- Bloqueos en la semana próxima: el endpoint de disponibilidad solo devuelve bloqueos futuros.
 (1,date_trunc('week',CURRENT_DATE)::date + 7 + time '08:00',date_trunc('week',CURRENT_DATE)::date + 7 + time '12:00'),
 (1,date_trunc('week',CURRENT_DATE)::date + 11 + time '10:40',date_trunc('week',CURRENT_DATE)::date + 11 + time '11:20');
INSERT INTO sesiones (id_sesion,id_reserva,fecha_hora_inicio_real,fecha_hora_fin_real,asistencia,estado_sesion)
SELECT 200+n,200+n,inicio,inicio+interval '40 minutes',CASE WHEN n=3 THEN 'NO_ASISTIO' ELSE 'ASISTIO' END,'FINALIZADA'
FROM agenda_demo JOIN reservas ON id_reserva=200+n WHERE estado_reserva='COMPLETADA';
-- Las cuatro sesiones asistidas más recientes quedan pendientes; las dos siguientes
-- son borradores. El resto tiene un informe firmado con plantillas ficticias.
WITH asistidas AS (
 SELECT s.id_sesion,r.id_paciente,s.fecha_hora_fin_real,
        row_number() OVER (ORDER BY s.fecha_hora_fin_real DESC,s.id_sesion DESC) AS recencia,
        row_number() OVER (ORDER BY s.fecha_hora_fin_real,s.id_sesion) AS secuencia
 FROM sesiones s JOIN reservas r USING (id_reserva)
 WHERE s.estado_sesion='FINALIZADA' AND s.asistencia='ASISTIO'
), textos AS (
 SELECT *, ((secuencia + id_paciente) % 6)::integer + 1 AS plantilla FROM asistidas
)
INSERT INTO reportes_sesion (id_sesion,observaciones_iniciales,objetivos_trabajados,nivel_ayuda,proximos_pasos,estado_reporte,id_usuario_firma,fecha_firma)
SELECT id_sesion,
 (ARRAY['Participó en actividades breves con apoyo visual.','Respondió a consignas sencillas con pausas.','Mostró interés en juegos de palabras y aceptó indicaciones.','Mantuvo la atención durante una actividad de clasificación.','Siguió el juego con recordatorios verbales ocasionales.','Identificó imágenes conocidas durante el intercambio.'])[plantilla],
 (ARRAY['Practicar turnos de conversación.','Reforzar instrucciones de dos pasos.','Favorecer palabras en frases cortas.','Ampliar vocabulario mediante imágenes.','Trabajar turnos y comprensión de preguntas.','Describir objetos con palabras conocidas.'])[plantilla],
 (1 + ((secuencia-1) % 5))::text,
 (ARRAY['Continuar con juegos de turnos.','Retomar instrucciones con apoyo visual.','Practicar frases breves en el juego.','Continuar la clasificación por categorías.','Repetir preguntas sencillas en contexto.','Ampliar descripciones con imágenes.'])[plantilla],
 CASE WHEN recencia <= 6 THEN 'BORRADOR' ELSE 'FIRMADO' END,
 CASE WHEN recencia <= 6 THEN NULL ELSE 2 END,
 CASE WHEN recencia <= 6 THEN NULL ELSE least(now(),fecha_hora_fin_real + interval '10 minutes') END
FROM textos WHERE recencia > 4;
INSERT INTO conversaciones (id_conversacion,id_tutor,id_terapeuta,estado) VALUES (100,1,1,'ACTIVA');
INSERT INTO mensajes (id_conversacion,id_usuario_emisor,texto_mensaje,leido) VALUES
 (100,3,'Mensaje ficticio: consulta sobre la actividad.',false),(100,2,'Respuesta ficticia de seguimiento.',true);
INSERT INTO valoraciones_sesion (id_sesion,id_usuario,calificacion,comentario) VALUES
 (201,3,5,'Valoración ficticia.'),(204,3,4,'Ejemplo de valoración.');
INSERT INTO actividades (id_actividad,id_paciente,nombre_actividad,descripcion,estado_actividad) VALUES (100,100,'Actividad de muestra','Contenido ficticio','COMPLETADA');
INSERT INTO mundos (id_mundo,id_actividad,nombre_mundo,descripcion) VALUES (100,100,'Habla','Mundo de demostracion');
INSERT INTO niveles (id_nivel,id_mundo,nombre_nivel,orden) VALUES (100,100,'Nivel de ejemplo',1);
INSERT INTO resultados_nivel (id_paciente,id_nivel,numero_intento,puntaje,estrellas_obtenidas,experiencia_otorgada,fecha_realizacion) VALUES
 (100,100,1,70,2,20,now()-interval '2 days'),(100,100,2,90,3,30,now()-interval '1 day');
INSERT INTO incidencias (tipo,solicitud,solicitante,id_usuario,rol_solicitante,responsable,prioridad,estado,id_terapeuta) VALUES
 ('Solicitud de Asistencia / Cambio Estándar','Ejemplo ficticio: revisar pantalla de agenda.','Terapeuta Local',2,'TERAPEUTA','soporte',2,'RECIBIDA',1),
 ('Solicitud de Información','Ejemplo ficticio: consulta de uso.','Terapeuta Local',2,'TERAPEUTA','admin',1,'RESUELTA',1);

-- Evita colisiones con los identificadores explícitos de demostración.
DO $$ DECLARE t text; seq text; maxid bigint; BEGIN
  FOREACH t IN ARRAY ARRAY['usuarios','terapeutas','pacientes','expedientes','tratamientos','reservas','sesiones','conversaciones','actividades','mundos','niveles'] LOOP
    SELECT pg_get_serial_sequence('public.'||t, a.attname) INTO seq FROM pg_attribute a WHERE a.attrelid=('public.'||t)::regclass AND a.attidentity<>'' LIMIT 1;
    EXECUTE format('SELECT max(%I) FROM public.%I', (SELECT a.attname FROM pg_attribute a WHERE a.attrelid=('public.'||t)::regclass AND a.attidentity<>'' LIMIT 1), t) INTO maxid;
    IF seq IS NOT NULL AND maxid IS NOT NULL THEN PERFORM setval(seq,maxid,true); END IF;
  END LOOP;
END $$;
COMMIT;
