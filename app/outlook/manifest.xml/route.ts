import { publicOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

/** Fixed id: Outlook recognises updates of the same add-in by it. */
const ADDIN_ID = "5e10c367-bbec-4d6f-8a74-cab661698692";

function xml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Manifest of the Outlook add-in, with the address it was downloaded from.
 * Download it from https://localhost:3443/outlook/manifest.xml (npm run outlook)
 * and add it in Outlook: Get add-ins → My add-ins → Add a custom add-in → From file.
 */
export function GET(req: Request) {
  // The add-in must be served over https: behind `npm run outlook` this is https://localhost:3443.
  const h = req.headers;
  const origin = h.get("x-forwarded-proto") === "https" ? `https://${h.get("x-forwarded-host") ?? h.get("host")}` : publicOrigin(req);
  const o = xml(origin);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<OfficeApp xmlns="http://schemas.microsoft.com/office/appforoffice/1.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:bt="http://schemas.microsoft.com/office/officeappbasictypes/1.0" xmlns:mailappor="http://schemas.microsoft.com/office/mailappversionoverrides/1.0" xsi:type="MailApp">
  <Id>${ADDIN_ID}</Id>
  <Version>1.0.0.0</Version>
  <ProviderName>Sala de reuniones</ProviderName>
  <DefaultLocale>es-ES</DefaultLocale>
  <DisplayName DefaultValue="Reunión con Claude"/>
  <Description DefaultValue="Convierte una reunión de Outlook en una sala donde los Claudes de cada participante preparan la reunión y el acta."/>
  <IconUrl DefaultValue="${o}/outlook/icon-64.png"/>
  <HighResolutionIconUrl DefaultValue="${o}/outlook/icon-128.png"/>
  <SupportUrl DefaultValue="${o}/"/>
  <AppDomains>
    <AppDomain>${o}</AppDomain>
  </AppDomains>
  <Hosts>
    <Host Name="Mailbox"/>
  </Hosts>
  <Requirements>
    <Sets>
      <Set Name="Mailbox" MinVersion="1.1"/>
    </Sets>
  </Requirements>
  <FormSettings>
    <Form xsi:type="ItemRead">
      <DesktopSettings>
        <SourceLocation DefaultValue="${o}/outlook/taskpane.html"/>
        <RequestedHeight>250</RequestedHeight>
      </DesktopSettings>
    </Form>
    <Form xsi:type="ItemEdit">
      <DesktopSettings>
        <SourceLocation DefaultValue="${o}/outlook/taskpane.html"/>
      </DesktopSettings>
    </Form>
  </FormSettings>
  <Permissions>ReadWriteItem</Permissions>
  <Rule xsi:type="RuleCollection" Mode="Or">
    <Rule xsi:type="ItemIs" ItemType="Appointment" FormType="Edit"/>
    <Rule xsi:type="ItemIs" ItemType="Appointment" FormType="Read"/>
  </Rule>
  <DisableEntityHighlighting>false</DisableEntityHighlighting>
  <VersionOverrides xmlns="http://schemas.microsoft.com/office/mailappversionoverrides" xsi:type="VersionOverridesV1_0">
    <Requirements>
      <bt:Sets DefaultMinVersion="1.3">
        <bt:Set Name="Mailbox"/>
      </bt:Sets>
    </Requirements>
    <Hosts>
      <Host xsi:type="MailHost">
        <DesktopFormFactor>
          <ExtensionPoint xsi:type="AppointmentOrganizerCommandSurface">
            <OfficeTab id="TabDefault">
              <Group id="salaOrganizerGroup">
                <Label resid="groupLabel"/>
                <Control xsi:type="Button" id="salaOrganizerButton">
                  <Label resid="organizerLabel"/>
                  <Supertip>
                    <Title resid="organizerLabel"/>
                    <Description resid="organizerTip"/>
                  </Supertip>
                  <Icon>
                    <bt:Image size="16" resid="icon16"/>
                    <bt:Image size="32" resid="icon32"/>
                    <bt:Image size="80" resid="icon80"/>
                  </Icon>
                  <Action xsi:type="ShowTaskpane">
                    <SourceLocation resid="taskpaneUrl"/>
                  </Action>
                </Control>
              </Group>
            </OfficeTab>
          </ExtensionPoint>
          <ExtensionPoint xsi:type="AppointmentAttendeeCommandSurface">
            <OfficeTab id="TabDefault">
              <Group id="salaAttendeeGroup">
                <Label resid="groupLabel"/>
                <Control xsi:type="Button" id="salaAttendeeButton">
                  <Label resid="attendeeLabel"/>
                  <Supertip>
                    <Title resid="attendeeLabel"/>
                    <Description resid="attendeeTip"/>
                  </Supertip>
                  <Icon>
                    <bt:Image size="16" resid="icon16"/>
                    <bt:Image size="32" resid="icon32"/>
                    <bt:Image size="80" resid="icon80"/>
                  </Icon>
                  <Action xsi:type="ShowTaskpane">
                    <SourceLocation resid="taskpaneUrl"/>
                  </Action>
                </Control>
              </Group>
            </OfficeTab>
          </ExtensionPoint>
        </DesktopFormFactor>
      </Host>
    </Hosts>
    <Resources>
      <bt:Images>
        <bt:Image id="icon16" DefaultValue="${o}/outlook/icon-16.png"/>
        <bt:Image id="icon32" DefaultValue="${o}/outlook/icon-32.png"/>
        <bt:Image id="icon80" DefaultValue="${o}/outlook/icon-80.png"/>
      </bt:Images>
      <bt:Urls>
        <bt:Url id="taskpaneUrl" DefaultValue="${o}/outlook/taskpane.html"/>
      </bt:Urls>
      <bt:ShortStrings>
        <bt:String id="groupLabel" DefaultValue="Sala de Claude"/>
        <bt:String id="organizerLabel" DefaultValue="Reunión con Claude"/>
        <bt:String id="attendeeLabel" DefaultValue="Abrir sala de Claude"/>
      </bt:ShortStrings>
      <bt:LongStrings>
        <bt:String id="organizerTip" DefaultValue="Crea una sala para esta reunión: cada participante trae a su Claude con el contexto de su equipo y sale un acta con compromisos. Añade el enlace a la convocatoria."/>
        <bt:String id="attendeeTip" DefaultValue="Abre la sala de Claude de esta reunión para preparar el contexto de tu Claude."/>
      </bt:LongStrings>
    </Resources>
  </VersionOverrides>
</OfficeApp>
`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Content-Disposition": 'attachment; filename="sala-de-claude-outlook.xml"' },
  });
}
