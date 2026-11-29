\set ON_ERROR_STOP on
-- Solo lectura; ejecutar sobre la copia local recién sembrada.
SELECT fecha_hora_inicio::date AS dia, to_char(fecha_hora_inicio, 'Dy') AS dia_semana,
       count(*) AS citas, count(*) FILTER (WHERE estado_reserva='COMPLETADA') AS completadas,
       count(*) FILTER (WHERE estado_reserva='CONFIRMADA') AS confirmadas,
       count(*) FILTER (WHERE estado_reserva='PENDIENTE') AS pendientes,
       count(*) FILTER (WHERE estado_reserva='CANCELADA') AS canceladas
FROM reservas GROUP BY 1,2 ORDER BY 1;
SELECT estado_reserva, count(*) FROM reservas GROUP BY 1 ORDER BY 1;
SELECT estado_sesion, asistencia, count(*) FROM sesiones GROUP BY 1,2 ORDER BY 1,2;
SELECT coalesce(r.estado_reporte,'SIN_REPORTE') AS estado, count(*)
FROM sesiones s LEFT JOIN reportes_sesion r USING (id_sesion)
WHERE s.asistencia='ASISTIO' GROUP BY 1 ORDER BY 1;
SELECT v.fecha_hora_inicio::date AS dia, count(*) AS pendientes_de_redactar
FROM sesiones s JOIN reservas v USING (id_reserva) LEFT JOIN reportes_sesion r USING (id_sesion)
WHERE s.estado_sesion='FINALIZADA' AND s.asistencia='ASISTIO' AND r.id_reporte_sesion IS NULL
GROUP BY 1 ORDER BY 1;
SELECT b.inicio,b.fin FROM bloqueos_agenda b ORDER BY b.inicio;

DO $$ DECLARE fines integer; solapes integer; bloqueos integer; fuera_horario integer; sin_reporte integer; pendientes_antiguos integer; borradores integer; firmados integer; BEGIN
 SELECT count(*) INTO fines FROM reservas WHERE extract(isodow FROM fecha_hora_inicio) IN (6,7);
 SELECT count(*) INTO solapes FROM reservas a JOIN reservas b ON a.id_terapeuta=b.id_terapeuta AND a.id_reserva<b.id_reserva
   AND tstzrange(a.fecha_hora_inicio,a.fecha_hora_fin,'[)') && tstzrange(b.fecha_hora_inicio,b.fecha_hora_fin,'[)');
 SELECT count(*) INTO bloqueos FROM reservas r JOIN bloqueos_agenda b ON r.id_terapeuta=b.id_terapeuta
   AND tstzrange(r.fecha_hora_inicio,r.fecha_hora_fin,'[)') && tstzrange(b.inicio,b.fin,'[)');
 SELECT count(*) INTO fuera_horario FROM reservas WHERE fecha_hora_inicio::time < time '08:00' OR fecha_hora_fin::time > time '17:00'
   OR fecha_hora_fin-fecha_hora_inicio <> interval '40 minutes';
 SELECT count(*) INTO sin_reporte FROM sesiones s JOIN reservas v USING(id_reserva) LEFT JOIN reportes_sesion r USING(id_sesion)
   WHERE s.estado_sesion='FINALIZADA' AND s.asistencia='ASISTIO' AND v.fecha_hora_fin<=now() AND r.id_reporte_sesion IS NULL;
 SELECT count(*) INTO pendientes_antiguos FROM sesiones s JOIN reservas v USING(id_reserva) LEFT JOIN reportes_sesion r USING(id_sesion)
   WHERE s.estado_sesion='FINALIZADA' AND s.asistencia='ASISTIO' AND r.id_reporte_sesion IS NULL
   AND v.fecha_hora_inicio::date < (SELECT min(d::date) FROM
     (SELECT d FROM generate_series(CURRENT_DATE - 7,CURRENT_DATE,interval '1 day') d WHERE extract(isodow FROM d)<=5 ORDER BY d DESC LIMIT 3) dias);
 SELECT count(*) FILTER (WHERE estado_reporte='BORRADOR'),count(*) FILTER (WHERE estado_reporte='FIRMADO') INTO borradores,firmados FROM reportes_sesion;
 RAISE NOTICE 'Fines de semana: %, solapes: %, choques con bloqueos: %, fuera de horario/duración: %, sin reporte: %, pendientes antiguos: %, borradores: %, firmados: %', fines,solapes,bloqueos,fuera_horario,sin_reporte,pendientes_antiguos,borradores,firmados;
 IF fines<>0 OR solapes<>0 OR bloqueos<>0 OR fuera_horario<>0 OR sin_reporte NOT BETWEEN 3 AND 5 OR pendientes_antiguos<>0 OR borradores<>2 OR firmados<3 THEN RAISE EXCEPTION 'Falló la comprobación de la semilla'; END IF;
END $$;
