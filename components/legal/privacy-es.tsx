import Link from "next/link";

import { Card } from "@/components/ui/card";
import { LegalSection as Section, legalLinkClass as linkClass, TranslationNote } from "@/components/legal/parts";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { COOKIE_MAX_AGE_LABELS, legalStandFor, OPERATOR, RETENTION_MONTHS, SUPERVISORY_AUTHORITY } from "@/lib/legal";

const MAX_AGE = COOKIE_MAX_AGE_LABELS.es;

/** 018/FR-010: traduccion espanola de la politica de privacidad - solo informativa; vinculante es la version alemana. */
export function PrivacyPolicyEs() {
  return (
    <Card className="space-y-5 break-words text-sm leading-relaxed text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-accent">Información legal</p>
        <h1 className="mt-1 text-2xl font-bold">Política de privacidad</h1>
      </div>

      <TranslationNote>
        Esta traducción tiene carácter meramente informativo. Jurídicamente vinculante es la versión alemana.
      </TranslationNote>

      <Section title="1. Responsable">
        <address className="not-italic">
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.postalCodeCity}
          <br />
          Correo electrónico:{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>
        </address>
      </Section>

      <Section title="2. Resumen">
        <p>
          Con la Votación del Stammtisch puedes crear votaciones, compartirlas mediante un enlace y participar sin
          cuenta de usuario. No hay registro, ni seguimiento, ni servicios de análisis o publicidad, ni fuentes o
          contenidos cargados desde servidores ajenos.
        </p>
      </Section>

      <Section title="3. Visita del sitio web">
        <p>
          Al abrir las páginas, nuestro proveedor de alojamiento procesa los datos de acceso técnicamente necesarios:
          dirección IP, hora, dirección solicitada, tipo de navegador y de dispositivo. Esto es necesario para servir
          las páginas y proteger el funcionamiento. La base jurídica es el art. 6, apdo. 1, letra f del RGPD (interés
          legítimo en un servicio seguro y operativo). El proveedor de alojamiento solo guarda los datos de acceso
          durante poco tiempo y no los combina con otros datos.
        </p>
        <p>
          <strong>Protección contra abusos:</strong> Para que nadie inunde las votaciones con entradas masivas,
          contamos cuántas acciones (p. ej. propuestas, votos, nuevas votaciones) llegan en poco tiempo desde la misma
          dirección IP. No guardamos la dirección IP en sí, sino solo una huella calculada a partir de ella que no se
          puede revertir, junto con la hora de la acción. Estas entradas se borran como muy tarde a las 2 horas. Los
          contadores por votación de resúmenes con IA, comprobaciones de clave y preguntas a la ayuda no contienen
          ninguna dirección IP y se borran a las 24 horas. La base jurídica es el art. 6, apdo. 1, letra f del RGPD
          (interés legítimo en un servicio operativo y libre de abusos).
        </p>
      </Section>

      <Section title="4. Cookies">
        <p>
          Cuando te apuntas a una votación, guardamos dos cookies en tu navegador, y una tercera si eres el
          organizador de una votación. Son técnicamente necesarias para reconocerte y para que tus votos, propuestas
          y argumentos sigan asignados a ti. Si eliges un idioma en la cabecera, lo recordamos en otra cookie. Para
          ello no se requiere consentimiento (art. 25, apdo. 2, n.º 2 de la TDDDG, ley alemana de protección de datos
          en telecomunicaciones y servicios digitales).
        </p>
        <dl className="space-y-2 rounded-md bg-soft p-3 ring-1 ring-rule">
          <div>
            <dt className="font-mono text-xs font-bold">display_name_&lt;votación&gt;</dt>
            <dd>Tu nombre visible para esta votación. Duración: {MAX_AGE}.</dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">client_id_&lt;votación&gt;</dt>
            <dd>
              Un identificador aleatorio que te asigna tus votos, apoyos, propuestas y argumentos. Duración: {MAX_AGE}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">admin_&lt;votación&gt;</dt>
            <dd>
              Solo para el organizador: la clave de administración secreta que te identifica como organizador de esta
              votación. Duración: {MAX_AGE}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">{LOCALE_COOKIE}</dt>
            <dd>
              Solo si eliges tú mismo un idioma: el idioma elegido (de, en, es o fr). Sin esta cookie, el idioma
              depende de la configuración de tu navegador. Duración: {MAX_AGE}.
            </dd>
          </div>
        </dl>
        <p>
          Puedes borrar las cookies en tu navegador en cualquier momento. Después, la votación te tratará como a una
          persona nueva. En las páginas de aviso legal y privacidad no se instalan cookies, salvo que elijas un idioma
          allí.
        </p>
      </Section>

      <Section title="5. Participación en votaciones">
        <p>Tratamos los datos que tú mismo introduces al usar la aplicación:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            al crear una votación: título, opciones, tu nombre como organizador y una huella no reversible de la clave
            de administración (la clave en sí no se guarda);
          </li>
          <li>
            como organizador, si la introduces voluntariamente: tu dirección de correo electrónico. Solo la usamos
            para enviarte el resultado al final de la votación; nadie más que tú la ve;
          </li>
          <li>
            como organizador, si los defines voluntariamente: un título propio, una imagen de fondo y un logotipo.
            Son visibles para todos los que tienen el enlace; sube solo imágenes en las que no aparezcan personas o
            para las que tengas permiso;
          </li>
          <li>
            como organizador, si la guardas voluntariamente: tu clave de OpenAI (cifrada), sus cuatro últimos
            caracteres, su estado de comprobación y fechas. Solo la usamos para crear resúmenes de tu votación si falla
            nuestro servicio de IA y para responder a tus preguntas a la ayuda en el área del organizador. La base
            jurídica es el art. 6, apdo. 1, letra b del RGPD (prestación de la función que has solicitado);
          </li>
          <li>al apuntarte: tu nombre visible y el identificador aleatorio;</li>
          <li>
            al participar: las opciones y argumentos en contra o a favor que añadas (cada uno con tu nombre visible y
            tu identificador), tus votos (con identificador y nombre visible) y tus apoyos a argumentos (con
            identificador).
          </li>
        </ul>
        <p>
          <strong>Quién ve qué:</strong> Todos los que tienen el enlace de la votación ven el título, las opciones y
          los argumentos con el nombre visible de quien los escribió. De los apoyos a argumentos solo se muestra el
          número. En cuanto a los votos, el organizador decide si la votación es abierta o secreta; esto se indica
          encima de la lista antes de votar. En una votación abierta, cada opción muestra el nombre visible de todos
          los que la votaron, y el organizador también recibe estos nombres en el correo del resultado si ha
          guardado una dirección. En una votación secreta solo se muestra el número, no quién votó.
        </p>
        <p>
          La finalidad es llevar a cabo la votación. La base jurídica es el art. 6, apdo. 1, letra f del RGPD (interés
          legítimo en una votación sencilla sin cuenta de usuario). No tienes que usar tu nombre real: puedes usar un
          apodo.
        </p>
      </Section>

      <Section title="6. Notificación al operador, resumen con IA y ayuda">
        <p>
          Cuando alguien se apunta a una votación con un nombre, el operador recibe un correo con el nombre, la hora,
          el título de la votación y el enlace. Así mantiene una visión de quién participa en una votación. La base
          jurídica es el art. 6, apdo. 1, letra f del RGPD. Para el envío utilizamos un servicio de correo (véase el
          apartado 7).
        </p>
        <p>
          <strong>Resumen con IA:</strong> Cuando haces clic en «Resumir» en una votación, enviamos el título, las
          opciones, el número de votos y los argumentos en contra y a favor de esa votación, cada uno con el nombre
          visible de quien lo escribió, a nuestro servicio de automatización n8n. Allí un modelo de IA de Anthropic
          (Claude) redacta un resumen que solo se te muestra a ti y no se guarda en ningún sitio. No se transmiten
          identificadores, votos de personas concretas ni tu dirección IP. La base jurídica es el art. 6, apdo. 1,
          letra f del RGPD (interés legítimo en una visión rápida de la votación).
        </p>
        <p>
          Si nuestro servicio de IA (n8n) no está disponible y el organizador de la votación ha guardado su propia
          clave de OpenAI, nuestro servidor envía los mismos datos (título, propuestas, número de votos, argumentos en
          contra y a favor con nombre visible; sin identificadores ni dirección IP) directamente a OpenAI. La
          solicitud se hace a través de la cuenta de OpenAI del organizador. Indicamos técnicamente a OpenAI que no
          guarde la solicitud de forma permanente. Cuánto tiempo conserva OpenAI los datos para detectar abusos y si
          los usa para otros fines depende de las condiciones de OpenAI y de la configuración de la cuenta del
          organizador. La página no indica cuál de las dos vías se ha usado. El resumen solo se te muestra a ti y
          nosotros no lo guardamos. La base jurídica es el art. 6, apdo. 1, letra f del RGPD.
        </p>
        <p>
          <strong>Ayuda en el área del organizador:</strong> Si como organizador haces una pregunta a la ayuda,
          nuestro servidor envía tu pregunta a OpenAI con tu clave de OpenAI: primero para encontrar apartados
          adecuados de nuestro manual del producto y de esta política de privacidad, y después junto con esos
          apartados para redactar la respuesta. No se transmiten identificadores, cookies ni tu dirección IP. La
          pregunta y la respuesta solo se te muestran a ti y no las guardamos; solo registramos datos técnicos como
          la longitud de la pregunta, los apartados encontrados y la duración. No introduzcas datos personales en la
          pregunta. La base jurídica es el art. 6, apdo. 1, letra b del RGPD (prestación de la función que has
          solicitado).
        </p>
        <p>
          <strong>Traducción de textos:</strong> Si ves una votación en otro idioma, nuestro servidor envía los textos de la votación (título o pregunta principal, título propio, propuestas y argumentos) a OpenAI una vez por texto e idioma para traducirlos. No se transmiten nombres visibles, identificadores, cookies ni direcciones IP. La solicitud se hace a través de la cuenta de OpenAI del operador; indicamos técnicamente a OpenAI que no la guarde de forma permanente. Guardamos las traducciones junto con la votación. La base jurídica es el art. 6, apdo. 1, letra f del RGPD (interés legítimo en mostrar la votación en el idioma elegido).
        </p>
      </Section>

      <Section title="7. Destinatarios y transferencias a terceros países">
        <p>Utilizamos los siguientes proveedores como encargados del tratamiento (art. 28 del RGPD):</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Vercel Inc.</strong> (EE. UU.): alojamiento. El tratamiento en el servidor tiene lugar en
            Fráncfort del Meno.
          </li>
          <li>
            <strong>Supabase Inc.</strong> (EE. UU.): base de datos. Los datos de las votaciones se guardan en
            Londres (Reino Unido). Para el Reino Unido existe una decisión de adecuación de la Comisión Europea.
          </li>
          <li>
            <strong>Resend</strong> (EE. UU.): envío de los correos de notificación al operador y de los correos de
            resultado a los organizadores.
          </li>
          <li>
            <strong>n8n GmbH</strong> (Alemania): automatización del resumen con IA (n8n Cloud).
          </li>
          <li>
            <strong>Anthropic PBC</strong> (EE. UU.): modelo de IA Claude para el resumen con IA.
          </li>
          <li>
            <strong>OpenAI Ireland Ltd.</strong> (Irlanda) o <strong>OpenAI OpCo, LLC</strong> (EE. UU.): traducción de los textos de una votación a través de la cuenta del operador.
          </li>
        </ul>
        <p>
          Cuando se transfieren datos a EE. UU. o se accede a ellos desde allí, esto se basa en el Marco de
          Privacidad de Datos UE-EE. UU., si el proveedor está certificado conforme a él, y en los demás casos en las
          cláusulas contractuales tipo de la UE (art. 46 del RGPD).
        </p>
        <p>
          <strong>Otros destinatarios:</strong> Si el organizador de una votación ha guardado su propia clave de
          OpenAI, transmitimos a OpenAI los datos indicados en el apartado 6 cuando nuestro servicio de IA no está
          disponible o cuando el organizador hace una pregunta a la ayuda (OpenAI Ireland Ltd., Irlanda, u OpenAI
          OpCo, LLC, EE. UU.). OpenAI los trata entonces por encargo del organizador, sobre la base de su contrato con
          OpenAI, no por encargo nuestro. El tratamiento puede tener lugar en EE. UU. (Marco de Privacidad de Datos
          UE-EE. UU. o cláusulas contractuales tipo de OpenAI). No se transmiten datos a otros terceros.
        </p>
      </Section>

      <Section title="8. Plazo de conservación">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Las votaciones se borran automáticamente {RETENTION_MONTHS} meses después de su creación, con todas las
            opciones, votos, argumentos, apoyos y la dirección de correo del organizador. Puedes eliminar la dirección
            antes en cualquier momento desde el área del organizador. Las imágenes subidas por el organizador (fondo,
            logotipo) también se borran con la votación.
          </li>
          <li>Las cookies caducan al cabo de {MAX_AGE}, salvo que las borres antes.</li>
          <li>El operador borra los correos de notificación como muy tarde a los {RETENTION_MONTHS} meses.</li>
          <li>
            Las entradas de protección contra abusos (huella de la dirección IP) se borran como muy tarde a las 2
            horas; los contadores por votación de resúmenes con IA, comprobaciones de clave y preguntas a la ayuda, a
            las 24 horas.
          </li>
          <li>
            Una clave de OpenAI guardada se borra cuando el organizador la elimina y, como muy tarde, con la votación.
            Nuestro plan de base de datos no crea copias de seguridad.
          </li>
          <li>
            Las traducciones del título, el título propio, las propuestas y los argumentos se eliminan junto con la votación.
          </li>
        </ul>
      </Section>

      <Section title="9. Obligación de facilitar datos, decisiones automatizadas">
        <p>
          No estás obligado a facilitar datos. Sin embargo, sin nombre visible no puedes participar en una votación.
          No se toman decisiones automatizadas ni se elaboran perfiles.
        </p>
      </Section>

      <Section title="10. Tus derechos">
        <p>
          Tienes derecho de acceso (art. 15 del RGPD), rectificación (art. 16), supresión (art. 17), limitación del
          tratamiento (art. 18) y portabilidad de los datos (art. 20).
        </p>
        <p>
          <strong>Derecho de oposición (art. 21 del RGPD):</strong> Como tratamos tus datos sobre la base de intereses
          legítimos, puedes oponerte al tratamiento en cualquier momento por motivos relacionados con tu situación
          particular.
        </p>
        <p>
          Como no hay cuentas de usuario, escribe para ello un correo a{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>{" "}
          indicando el enlace de la votación y el nombre que usaste.
        </p>
      </Section>

      <Section title="11. Derecho a presentar una reclamación">
        <p>Puedes presentar una reclamación ante una autoridad de control de protección de datos. La competente para nosotros es:</p>
        <address className="not-italic" lang="de">
          {SUPERVISORY_AUTHORITY.name}
          <br />
          {SUPERVISORY_AUTHORITY.street}
          <br />
          {SUPERVISORY_AUTHORITY.postalCodeCity}
          <br />
          <a href={SUPERVISORY_AUTHORITY.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {SUPERVISORY_AUTHORITY.url.replace("https://", "")}
          </a>
        </address>
      </Section>

      <p className="text-xs text-inkmute">Última actualización: {legalStandFor("es-ES")}</p>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3">
        <Link href="/impressum" className={linkClass}>
          Aviso legal
        </Link>
        <Link href="/" className={linkClass}>
          ← Volver al inicio
        </Link>
      </nav>
    </Card>
  );
}
