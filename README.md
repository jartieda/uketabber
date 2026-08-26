# UkeTabber

Aplicacion para escribir canciones en pentagrama y verlas en tablatura de ukelele sincronizada en tiempo real.

## Que puedes hacer

- Crear canciones y guardarlas automaticamente en localStorage.
- Abrir, renombrar, duplicar y eliminar proyectos.
- Editar notas desde el pentagrama (seleccion y atajos de teclado) y desde la tablatura.
- Cambiar afinacion, BPM, compas y duracion de notas.
- Reproducir la cancion con audio sintetizado.
- Exportar a TXT, exportar imagen y copiar tablatura al portapapeles.

## Scripts

- npm run dev
- npm run start
- npm run build
- npm run test

## Flujo recomendado

1. Crea una cancion desde la pantalla de proyectos.
2. Define titulo, afinacion, BPM y compas en la barra superior.
3. Anade notas con el selector o usando el teclado (A-G).
4. Tambien puedes crear notas haciendo clic en el pentagrama.
5. Ajusta trastes directamente en la tablatura.
6. Usa Guardar / Copiar / Exportar para compartir.

## Atajos de teclado

- A-G: anade una nota con la duracion seleccionada.
- Flecha arriba/abajo: sube o baja semitonos de la nota seleccionada.
- Shift + flecha arriba/abajo: sube o baja una octava.
- Delete / Backspace: elimina nota seleccionada.
- En celdas de tablatura:
	- Enter: confirmar edicion
	- Tab / Shift+Tab: confirmar y mover a la siguiente/anterior nota
	- Flecha izquierda/derecha: confirmar y navegar entre notas

## Edicion de tablatura

- Rango de trastes: 0-24.
- Puedes borrar una cuerda dejando la celda vacia.
- Los cambios en tablatura recalculan el pitch del pentagrama cuando hay posiciones validas.

## Notas tecnicas

- Stack: React + VexFlow + Tone.js.
- Persistencia local: localStorage (clave uketabber_projects).

## Despliegue en Cloud Run

Infra como codigo en [terraform/](terraform/). Pasos:

```bash
# 1. Autenticacion y proyecto
gcloud auth login
gcloud config set project TU_PROJECT_ID

# 2. Crear infraestructura base (Artifact Registry, Cloud Run, IAM)
cd terraform
cp terraform.tfvars.example terraform.tfvars   # edita project_id y opcionalmente custom_domain
terraform init
terraform apply

# 3. Build y push de la imagen (repite en cada release)
cd ..
REGION=us-central1
PROJECT_ID=TU_PROJECT_ID
REPO=uketabber-repo
gcloud auth configure-docker ${REGION}-docker.pkg.dev
docker build -t ${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO}/uketabber:latest \
  --build-arg REACT_APP_GA_MEASUREMENT_ID=G-XXXXXXXXXX .
docker push ${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO}/uketabber:latest

# 4. Forzar a Cloud Run a usar la nueva imagen
cd terraform
terraform apply
```

Si defines `custom_domain` en `terraform.tfvars`, Terraform crea el domain mapping; despues:

1. Ejecuta `terraform output domain_mapping_status` para ver los registros DNS a crear.
2. Anade esos registros (CNAME o A/AAAA) en tu proveedor de DNS.
3. Google emite y renueva el certificado SSL automaticamente una vez verificado el dominio.

## Analitica de uso (Google Analytics 4)

La app envia pageviews y eventos clave (nueva cancion, abrir, duplicar, renombrar,
eliminar, guardar, reproducir, exportar TXT/imagen, copiar) a GA4 usando
[src/utils/analytics.js](src/utils/analytics.js). Si no configuras un ID de medicion,
la analitica queda desactivada sin afectar la app (no-op).

1. Crea una propiedad GA4 en https://analytics.google.com y copia el Measurement ID (formato `G-XXXXXXXXXX`).
2. Pasa ese ID al build de Docker con `--build-arg REACT_APP_GA_MEASUREMENT_ID=G-XXXXXXXXXX` (ver paso 3 arriba).
3. Vuelve a desplegar (`docker push` + `terraform apply`) para que la nueva imagen incluya el ID.
4. En local (`npm run dev`), crea un `.env.local` con `REACT_APP_GA_MEASUREMENT_ID=G-XXXXXXXXXX` si quieres probar el tracking en desarrollo.
