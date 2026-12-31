# Copa Atahualpa

## Desarrollo

1. Instala dependencias con `npm install`.
2. Configura `DATABASE_URL` y `DIRECT_URL` en `.env.local`.
3. Ejecuta `npm run dev` y abre `http://localhost:3000`.
4. Ejecuta las pruebas con `npm test`.

## Administración

El panel está en `http://localhost:3000/admin`. Usa el usuario `admin` y la contraseña definida por `ADMIN_PASSWORD` en `.env.local`. El mismo valor debe configurarse como variable de entorno en el servidor de producción. Si falta, el panel y las operaciones de escritura responden con 503.

El panel permite crear, editar y eliminar equipos, jornadas y partidos. Un equipo o jornada con partidos asociados no puede eliminarse hasta retirar esos partidos.

Todos los partidos se juegan en la misma sede. El campo histórico `venue` conserva los valores anteriores en la base de datos y usa la sede común por defecto para los partidos nuevos; no se pide ni se muestra por partido.

Si dos dispositivos editan el mismo partido, el segundo recibe un aviso y no sobrescribe el marcador. Cada fase eliminatoria se revisa antes de crearla y se puede deshacer mientras ninguno de sus partidos haya comenzado.

## Despliegue

1. Haz un respaldo de la base de datos.
2. Aplica las migraciones con `npx prisma migrate deploy` antes de publicar el código nuevo.
3. Configura `DATABASE_URL`, `DIRECT_URL` y `ADMIN_PASSWORD` en el hosting.
4. Fuera de Vercel, define `SITE_URL` (por ejemplo `https://midominio.pe`) para que los enlaces compartidos muestren su imagen.
5. Compila con `npm run build`, que también genera el cliente de Prisma.

## Temporadas y eliminatorias

La temporada activa aparece en las páginas públicas y en el panel. La fase regular es todos contra todos a una vuelta: no se puede repetir un cruce y todos deben estar finalizados antes de las eliminatorias. Con ocho o más equipos, los ocho primeros juegan cuartos (1.º–8.º, 2.º–7.º, 3.º–6.º y 4.º–5.º), luego semifinales y final. Con cuatro a siete equipos, los cuatro primeros van directo a semifinales (1.º–4.º y 2.º–3.º). Con menos de cuatro no hay eliminatorias. Los empates en la tabla se resuelven por diferencia de goles, goles a favor, resultados entre los empatados y, por último, orden alfabético. Cada cruce es a partido único. Si termina empatado, el admin registra penales para definir al ganador. Los resultados eliminatorios no alteran la tabla de la fase regular.

Al finalizar ambas finales, el botón **Cerrar e iniciar nueva temporada** guarda una copia de la tabla oficial, los partidos eliminatorios y los campeones de Master y Libre. La nueva temporada comienza sin equipos, jornadas ni partidos. El histórico se consulta en `/history`.
