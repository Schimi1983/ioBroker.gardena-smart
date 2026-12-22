"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var names_exports = {};
__export(names_exports, {
  translatedName: () => translatedName
});
module.exports = __toCommonJS(names_exports);
const LANGUAGES = ["de", "ru", "pt", "nl", "fr", "it", "es", "pl", "uk", "zh-cn"];
const NAMES = {
  Valve: ["Ventil", "\u041A\u043B\u0430\u043F\u0430\u043D", "V\xE1lvula", "Ventiel", "Vanne", "Valvola", "V\xE1lvula", "Zaw\xF3r", "\u041A\u043B\u0430\u043F\u0430\u043D", "\u9600\u95E8"],
  "Device information": [
    "Ger\xE4teinformationen",
    "\u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u043E\u0431 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435",
    "Informa\xE7\xF5es do dispositivo",
    "Apparaatinformatie",
    "Informations sur l'appareil",
    "Informazioni sul dispositivo",
    "Informaci\xF3n del dispositivo",
    "Informacje o urz\u0105dzeniu",
    "\u0406\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0456\u044F \u043F\u0440\u043E \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439",
    "\u8BBE\u5907\u4FE1\u606F"
  ],
  "Not reachable": [
    "Nicht erreichbar",
    "\u041D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E",
    "N\xE3o acess\xEDvel",
    "Niet bereikbaar",
    "Injoignable",
    "Non raggiungibile",
    "No accesible",
    "Nieosi\u0105galne",
    "\u041D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0438\u0439",
    "\u65E0\u6CD5\u8BBF\u95EE"
  ],
  Model: ["Modell", "\u041C\u043E\u0434\u0435\u043B\u044C", "Modelo", "Model", "Mod\xE8le", "Modello", "Modelo", "Model", "\u041C\u043E\u0434\u0435\u043B\u044C", "\u578B\u53F7"],
  "Serial number": [
    "Seriennummer",
    "\u0421\u0435\u0440\u0438\u0439\u043D\u044B\u0439 \u043D\u043E\u043C\u0435\u0440",
    "N\xFAmero de s\xE9rie",
    "Serienummer",
    "Num\xE9ro de s\xE9rie",
    "Numero di serie",
    "N\xFAmero de serie",
    "Numer seryjny",
    "\u0421\u0435\u0440\u0456\u0439\u043D\u0438\u0439 \u043D\u043E\u043C\u0435\u0440",
    "\u5E8F\u5217\u53F7"
  ],
  "Firmware version": [
    "Firmware-Version",
    "\u0412\u0435\u0440\u0441\u0438\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438",
    "Vers\xE3o do firmware",
    "Firmwareversie",
    "Version du firmware",
    "Versione del firmware",
    "Versi\xF3n del firmware",
    "Wersja oprogramowania uk\u0142adowego",
    "\u0412\u0435\u0440\u0441\u0456\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438",
    "\u56FA\u4EF6\u7248\u672C"
  ],
  Battery: [
    "Batterie",
    "\u0411\u0430\u0442\u0430\u0440\u0435\u044F",
    "Bateria",
    "Batterij",
    "Batterie",
    "Batteria",
    "Bater\xEDa",
    "Bateria",
    "\u0411\u0430\u0442\u0430\u0440\u0435\u044F",
    "\u7535\u6C60"
  ],
  "Radio signal": [
    "Funksignal",
    "\u0420\u0430\u0434\u0438\u043E\u0441\u0438\u0433\u043D\u0430\u043B",
    "Sinal de r\xE1dio",
    "Radiosignaal",
    "Signal radio",
    "Segnale radio",
    "Se\xF1al de radio",
    "Sygna\u0142 radiowy",
    "\u0420\u0430\u0434\u0456\u043E\u0441\u0438\u0433\u043D\u0430\u043B",
    "\u65E0\u7EBF\u4FE1\u53F7"
  ],
  "Frost warning": [
    "Frostwarnung",
    "\u041F\u0440\u0435\u0434\u0443\u043F\u0440\u0435\u0436\u0434\u0435\u043D\u0438\u0435 \u043E \u0437\u0430\u043C\u043E\u0440\u043E\u0437\u043A\u0430\u0445",
    "Aviso de geada",
    "Vorstwaarschuwing",
    "Alerte de gel",
    "Avviso di gelo",
    "Aviso de heladas",
    "Ostrze\u017Cenie o mrozie",
    "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u0436\u0435\u043D\u043D\u044F \u043F\u0440\u043E \u0437\u0430\u043C\u043E\u0440\u043E\u0437\u043A\u0438",
    "\u971C\u51BB\u8B66\u544A"
  ],
  Temperature: [
    "Temperatur",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430",
    "Temperatura",
    "Temperatuur",
    "Temp\xE9rature",
    "Temperatura",
    "Temperatura",
    "Temperatura",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430",
    "\u6E29\u5EA6"
  ],
  "Firmware update": [
    "Firmware-Update",
    "\u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438",
    "Atualiza\xE7\xE3o do firmware",
    "Firmware-update",
    "Mise \xE0 jour du firmware",
    "Aggiornamento del firmware",
    "Actualizaci\xF3n del firmware",
    "Aktualizacja oprogramowania uk\u0142adowego",
    "\u041E\u043D\u043E\u0432\u043B\u0435\u043D\u043D\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438",
    "\u56FA\u4EF6\u66F4\u65B0"
  ],
  "Result of the last firmware update": [
    "Ergebnis des letzten Firmware-Updates",
    "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0433\u043E \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438",
    "Resultado da \xFAltima atualiza\xE7\xE3o do firmware",
    "Resultaat van de laatste firmware-update",
    "R\xE9sultat de la derni\xE8re mise \xE0 jour du firmware",
    "Risultato dell'ultimo aggiornamento del firmware",
    "Resultado de la \xFAltima actualizaci\xF3n del firmware",
    "Wynik ostatniej aktualizacji oprogramowania uk\u0142adowego",
    "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u043E\u0441\u0442\u0430\u043D\u043D\u044C\u043E\u0433\u043E \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043D\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438",
    "\u4E0A\u6B21\u56FA\u4EF6\u66F4\u65B0\u7684\u7ED3\u679C"
  ],
  "New firmware ready to install (empty = up to date)": [
    "Neue Firmware zur Installation bereit (leer = aktuell)",
    "\u041D\u043E\u0432\u0430\u044F \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430 \u0433\u043E\u0442\u043E\u0432\u0430 \u043A \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0435 (\u043F\u0443\u0441\u0442\u043E = \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u0430)",
    "Novo firmware pronto para instalar (vazio = atualizado)",
    "Nieuwe firmware klaar voor installatie (leeg = actueel)",
    "Nouveau firmware pr\xEAt \xE0 \xEAtre install\xE9 (vide = \xE0 jour)",
    "Nuovo firmware pronto per l'installazione (vuoto = aggiornato)",
    "Nuevo firmware listo para instalar (vac\xEDo = actualizado)",
    "Nowe oprogramowanie uk\u0142adowe gotowe do instalacji (puste = aktualne)",
    "\u041D\u043E\u0432\u0430 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430 \u0433\u043E\u0442\u043E\u0432\u0430 \u0434\u043E \u0432\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043D\u044F (\u043F\u043E\u0440\u043E\u0436\u043D\u044C\u043E = \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u0430)",
    "\u65B0\u56FA\u4EF6\u53EF\u4F9B\u5B89\u88C5(\u7A7A = \u5DF2\u662F\u6700\u65B0)"
  ],
  "Reset error messages": [
    "Fehlermeldungen zur\xFCcksetzen",
    "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u043E\u0431 \u043E\u0448\u0438\u0431\u043A\u0430\u0445",
    "Repor mensagens de erro",
    "Foutmeldingen resetten",
    "R\xE9initialiser les messages d'erreur",
    "Reimposta i messaggi di errore",
    "Restablecer mensajes de error",
    "Zresetuj komunikaty o b\u0142\u0119dach",
    "\u0421\u043A\u0438\u043D\u0443\u0442\u0438 \u043F\u043E\u0432\u0456\u0434\u043E\u043C\u043B\u0435\u043D\u043D\u044F \u043F\u0440\u043E \u043F\u043E\u043C\u0438\u043B\u043A\u0438",
    "\u91CD\u7F6E\u9519\u8BEF\u6D88\u606F"
  ],
  "Identify (LED flashes)": [
    "Identifizieren (LED blinkt)",
    "\u0418\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u0442\u044C (\u0441\u0432\u0435\u0442\u043E\u0434\u0438\u043E\u0434 \u043C\u0438\u0433\u0430\u0435\u0442)",
    "Identificar (LED pisca)",
    "Identificeren (led knippert)",
    "Identifier (la LED clignote)",
    "Identifica (il LED lampeggia)",
    "Identificar (el LED parpadea)",
    "Zidentyfikuj (dioda LED miga)",
    "\u0406\u0434\u0435\u043D\u0442\u0438\u0444\u0456\u043A\u0443\u0432\u0430\u0442\u0438 (\u0441\u0432\u0456\u0442\u043B\u043E\u0434\u0456\u043E\u0434 \u0431\u043B\u0438\u043C\u0430\u0454)",
    "\u8BC6\u522B(LED \u95EA\u70C1)"
  ],
  "Schedules paused": [
    "Zeitpl\xE4ne angehalten",
    "\u0420\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u044F \u043F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B",
    "Programa\xE7\xF5es em pausa",
    "Schema's gepauzeerd",
    "Programmes en pause",
    "Programmi in pausa",
    "Programas en pausa",
    "Harmonogramy wstrzymane",
    "\u0420\u043E\u0437\u043A\u043B\u0430\u0434\u0438 \u043F\u0440\u0438\u0437\u0443\u043F\u0438\u043D\u0435\u043D\u043E",
    "\u8BA1\u5212\u5DF2\u6682\u505C"
  ],
  "Schedules paused until (0 = not paused)": [
    "Zeitpl\xE4ne angehalten bis (0 = nicht angehalten)",
    "\u0420\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u044F \u043F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0434\u043E (0 = \u043D\u0435 \u043F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B)",
    "Programa\xE7\xF5es em pausa at\xE9 (0 = n\xE3o em pausa)",
    "Schema's gepauzeerd tot (0 = niet gepauzeerd)",
    "Programmes en pause jusqu'\xE0 (0 = pas en pause)",
    "Programmi in pausa fino a (0 = non in pausa)",
    "Programas en pausa hasta (0 = no en pausa)",
    "Harmonogramy wstrzymane do (0 = niewstrzymane)",
    "\u0420\u043E\u0437\u043A\u043B\u0430\u0434\u0438 \u043F\u0440\u0438\u0437\u0443\u043F\u0438\u043D\u0435\u043D\u043E \u0434\u043E (0 = \u043D\u0435 \u043F\u0440\u0438\u0437\u0443\u043F\u0438\u043D\u0435\u043D\u043E)",
    "\u8BA1\u5212\u6682\u505C\u81F3(0 = \u672A\u6682\u505C)"
  ],
  "Schedules (from the GARDENA app)": [
    "Zeitpl\xE4ne (aus der GARDENA App)",
    "\u0420\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u044F (\u0438\u0437 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F GARDENA)",
    "Programa\xE7\xF5es (da aplica\xE7\xE3o GARDENA)",
    "Schema's (uit de GARDENA-app)",
    "Programmes (de l'application GARDENA)",
    "Programmi (dall'app GARDENA)",
    "Programas (de la aplicaci\xF3n GARDENA)",
    "Harmonogramy (z aplikacji GARDENA)",
    "\u0420\u043E\u0437\u043A\u043B\u0430\u0434\u0438 (\u0456\u0437 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0443 GARDENA)",
    "\u8BA1\u5212(\u6765\u81EA GARDENA \u5E94\u7528)"
  ],
  "Open valve (true = open, false = close)": [
    "Ventil \xF6ffnen (true = auf, false = zu)",
    "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u043B\u0430\u043F\u0430\u043D (true = \u043E\u0442\u043A\u0440\u044B\u0442\u044C, false = \u0437\u0430\u043A\u0440\u044B\u0442\u044C)",
    "Abrir v\xE1lvula (true = abrir, false = fechar)",
    "Ventiel openen (true = open, false = dicht)",
    "Ouvrir la vanne (true = ouvrir, false = fermer)",
    "Apri valvola (true = apri, false = chiudi)",
    "Abrir v\xE1lvula (true = abrir, false = cerrar)",
    "Otw\xF3rz zaw\xF3r (true = otw\xF3rz, false = zamknij)",
    "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u043A\u043B\u0430\u043F\u0430\u043D (true = \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0438, false = \u0437\u0430\u043A\u0440\u0438\u0442\u0438)",
    "\u6253\u5F00\u9600\u95E8(true = \u6253\u5F00,false = \u5173\u95ED)"
  ],
  'Watering time when opened via "open"': [
    'Bew\xE4sserungsdauer beim \xD6ffnen \xFCber "open"',
    '\u0412\u0440\u0435\u043C\u044F \u043F\u043E\u043B\u0438\u0432\u0430 \u043F\u0440\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u0438 \u0447\u0435\u0440\u0435\u0437 "open"',
    'Tempo de rega ao abrir atrav\xE9s de "open"',
    'Bewateringstijd bij openen via "open"',
    `Dur\xE9e d'arrosage \xE0 l'ouverture via "open"`,
    `Durata dell'irrigazione all'apertura tramite "open"`,
    'Tiempo de riego al abrir mediante "open"',
    'Czas podlewania przy otwarciu przez "open"',
    '\u0427\u0430\u0441 \u043F\u043E\u043B\u0438\u0432\u0443 \u043F\u0440\u0438 \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0442\u0456 \u0447\u0435\u0440\u0435\u0437 "open"',
    '\u901A\u8FC7 "open" \u6253\u5F00\u65F6\u7684\u6D47\u6C34\u65F6\u957F'
  ],
  "Watering active": [
    "Bew\xE4sserung l\xE4uft",
    "\u041F\u043E\u043B\u0438\u0432 \u0432\u044B\u043F\u043E\u043B\u043D\u044F\u0435\u0442\u0441\u044F",
    "Rega ativa",
    "Bewatering actief",
    "Arrosage en cours",
    "Irrigazione attiva",
    "Riego activo",
    "Podlewanie aktywne",
    "\u041F\u043E\u043B\u0438\u0432 \u0442\u0440\u0438\u0432\u0430\u0454",
    "\u6B63\u5728\u6D47\u6C34"
  ],
  "Started by": [
    "Gestartet durch",
    "\u0417\u0430\u043F\u0443\u0449\u0435\u043D\u043E \u0447\u0435\u0440\u0435\u0437",
    "Iniciado por",
    "Gestart door",
    "D\xE9marr\xE9 par",
    "Avviato da",
    "Iniciado por",
    "Uruchomione przez",
    "\u0417\u0430\u043F\u0443\u0449\u0435\u043D\u043E \u0447\u0435\u0440\u0435\u0437",
    "\u542F\u52A8\u6765\u6E90"
  ],
  "Watering ends at (0 = not watering)": [
    "Bew\xE4sserung endet um (0 = l\xE4uft nicht)",
    "\u041F\u043E\u043B\u0438\u0432 \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u0442\u0441\u044F \u0432 (0 = \u043F\u043E\u043B\u0438\u0432 \u043D\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u044F\u0435\u0442\u0441\u044F)",
    "A rega termina \xE0s (0 = sem rega)",
    "Bewatering eindigt om (0 = geen bewatering)",
    "Fin de l'arrosage \xE0 (0 = pas d'arrosage)",
    "L'irrigazione termina alle (0 = nessuna irrigazione)",
    "El riego termina a las (0 = sin riego)",
    "Podlewanie ko\u0144czy si\u0119 o (0 = brak podlewania)",
    "\u041F\u043E\u043B\u0438\u0432 \u0437\u0430\u043A\u0456\u043D\u0447\u0438\u0442\u044C\u0441\u044F \u043E (0 = \u043F\u043E\u043B\u0438\u0432\u0443 \u043D\u0435\u043C\u0430\u0454)",
    "\u6D47\u6C34\u7ED3\u675F\u65F6\u95F4(0 = \u672A\u6D47\u6C34)"
  ],
  "Error (0 = no error)": [
    "Fehler (0 = kein Fehler)",
    "\u041E\u0448\u0438\u0431\u043A\u0430 (0 = \u043D\u0435\u0442 \u043E\u0448\u0438\u0431\u043A\u0438)",
    "Erro (0 = sem erro)",
    "Fout (0 = geen fout)",
    "Erreur (0 = aucune erreur)",
    "Errore (0 = nessun errore)",
    "Error (0 = sin error)",
    "B\u0142\u0105d (0 = brak b\u0142\u0119du)",
    "\u041F\u043E\u043C\u0438\u043B\u043A\u0430 (0 = \u043D\u0435\u043C\u0430\u0454 \u043F\u043E\u043C\u0438\u043B\u043A\u0438)",
    "\u9519\u8BEF(0 = \u65E0\u9519\u8BEF)"
  ],
  "Valve connected": [
    "Ventil angeschlossen",
    "\u041A\u043B\u0430\u043F\u0430\u043D \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D",
    "V\xE1lvula ligada",
    "Ventiel aangesloten",
    "Vanne raccord\xE9e",
    "Valvola collegata",
    "V\xE1lvula conectada",
    "Zaw\xF3r pod\u0142\u0105czony",
    "\u041A\u043B\u0430\u043F\u0430\u043D \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E",
    "\u9600\u95E8\u5DF2\u8FDE\u63A5"
  ],
  "Watering time when the button on the device is pressed": [
    "Bew\xE4sserungsdauer bei Tastendruck am Ger\xE4t",
    "\u0412\u0440\u0435\u043C\u044F \u043F\u043E\u043B\u0438\u0432\u0430 \u043F\u0440\u0438 \u043D\u0430\u0436\u0430\u0442\u0438\u0438 \u043A\u043D\u043E\u043F\u043A\u0438 \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435",
    "Tempo de rega ao premir o bot\xE3o no dispositivo",
    "Bewateringstijd bij indrukken van de knop op het apparaat",
    "Dur\xE9e d'arrosage en appuyant sur le bouton de l'appareil",
    "Durata dell'irrigazione premendo il pulsante sul dispositivo",
    "Tiempo de riego al pulsar el bot\xF3n del dispositivo",
    "Czas podlewania po naci\u015Bni\u0119ciu przycisku na urz\u0105dzeniu",
    "\u0427\u0430\u0441 \u043F\u043E\u043B\u0438\u0432\u0443 \u043F\u0440\u0438 \u043D\u0430\u0442\u0438\u0441\u043A\u0430\u043D\u043D\u0456 \u043A\u043D\u043E\u043F\u043A\u0438 \u043D\u0430 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457",
    "\u6309\u4E0B\u8BBE\u5907\u6309\u94AE\u65F6\u7684\u6D47\u6C34\u65F6\u957F"
  ],
  "Valve state": [
    "Ventilzustand",
    "\u0421\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043A\u043B\u0430\u043F\u0430\u043D\u0430",
    "Estado da v\xE1lvula",
    "Status van het ventiel",
    "\xC9tat de la vanne",
    "Stato della valvola",
    "Estado de la v\xE1lvula",
    "Stan zaworu",
    "\u0421\u0442\u0430\u043D \u043A\u043B\u0430\u043F\u0430\u043D\u0430",
    "\u9600\u95E8\u72B6\u6001"
  ],
  "Close all valves": [
    "Alle Ventile schlie\xDFen",
    "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0432\u0441\u0435 \u043A\u043B\u0430\u043F\u0430\u043D\u044B",
    "Fechar todas as v\xE1lvulas",
    "Alle ventielen sluiten",
    "Fermer toutes les vannes",
    "Chiudi tutte le valvole",
    "Cerrar todas las v\xE1lvulas",
    "Zamknij wszystkie zawory",
    "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \u0432\u0441\u0456 \u043A\u043B\u0430\u043F\u0430\u043D\u0438",
    "\u5173\u95ED\u6240\u6709\u9600\u95E8"
  ],
  "Measured values": [
    "Messwerte",
    "\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u043D\u044B\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    "Valores medidos",
    "Meetwaarden",
    "Valeurs mesur\xE9es",
    "Valori misurati",
    "Valores medidos",
    "Warto\u015Bci pomiarowe",
    "\u0412\u0438\u043C\u0456\u0440\u044F\u043D\u0456 \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F",
    "\u6D4B\u91CF\u503C"
  ],
  "Soil moisture": [
    "Bodenfeuchte",
    "\u0412\u043B\u0430\u0436\u043D\u043E\u0441\u0442\u044C \u043F\u043E\u0447\u0432\u044B",
    "Humidade do solo",
    "Bodemvochtigheid",
    "Humidit\xE9 du sol",
    "Umidit\xE0 del suolo",
    "Humedad del suelo",
    "Wilgotno\u015B\u0107 gleby",
    "\u0412\u043E\u043B\u043E\u0433\u0456\u0441\u0442\u044C \u0491\u0440\u0443\u043D\u0442\u0443",
    "\u571F\u58E4\u6E7F\u5EA6"
  ],
  "Soil temperature": [
    "Bodentemperatur",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u043F\u043E\u0447\u0432\u044B",
    "Temperatura do solo",
    "Bodemtemperatuur",
    "Temp\xE9rature du sol",
    "Temperatura del suolo",
    "Temperatura del suelo",
    "Temperatura gleby",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u0491\u0440\u0443\u043D\u0442\u0443",
    "\u571F\u58E4\u6E29\u5EA6"
  ],
  "Light intensity": [
    "Lichtst\xE4rke",
    "\u0418\u043D\u0442\u0435\u043D\u0441\u0438\u0432\u043D\u043E\u0441\u0442\u044C \u0441\u0432\u0435\u0442\u0430",
    "Intensidade da luz",
    "Lichtsterkte",
    "Intensit\xE9 lumineuse",
    "Intensit\xE0 della luce",
    "Intensidad de la luz",
    "Nat\u0119\u017Cenie \u015Bwiat\u0142a",
    "\u0406\u043D\u0442\u0435\u043D\u0441\u0438\u0432\u043D\u0456\u0441\u0442\u044C \u0441\u0432\u0456\u0442\u043B\u0430",
    "\u5149\u7167\u5F3A\u5EA6"
  ],
  "Air temperature": [
    "Lufttemperatur",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u0432\u043E\u0437\u0434\u0443\u0445\u0430",
    "Temperatura do ar",
    "Luchttemperatuur",
    "Temp\xE9rature de l'air",
    "Temperatura dell'aria",
    "Temperatura del aire",
    "Temperatura powietrza",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u043F\u043E\u0432\u0456\u0442\u0440\u044F",
    "\u7A7A\u6C14\u6E29\u5EA6"
  ],
  "Measure now": [
    "Jetzt messen",
    "\u0418\u0437\u043C\u0435\u0440\u0438\u0442\u044C \u0441\u0435\u0439\u0447\u0430\u0441",
    "Medir agora",
    "Nu meten",
    "Mesurer maintenant",
    "Misura ora",
    "Medir ahora",
    "Zmierz teraz",
    "\u0412\u0438\u043C\u0456\u0440\u044F\u0442\u0438 \u0437\u0430\u0440\u0430\u0437",
    "\u7ACB\u5373\u6D4B\u91CF"
  ],
  "Power socket": [
    "Steckdose",
    "\u0420\u043E\u0437\u0435\u0442\u043A\u0430",
    "Tomada",
    "Stopcontact",
    "Prise de courant",
    "Presa di corrente",
    "Enchufe",
    "Gniazdko",
    "\u0420\u043E\u0437\u0435\u0442\u043A\u0430",
    "\u63D2\u5EA7"
  ],
  "Power on (true = on, false = off)": [
    "Strom an (true = an, false = aus)",
    "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043F\u0438\u0442\u0430\u043D\u0438\u0435 (true = \u0432\u043A\u043B., false = \u0432\u044B\u043A\u043B.)",
    "Ligar a energia (true = ligado, false = desligado)",
    "Stroom aan (true = aan, false = uit)",
    "Courant activ\xE9 (true = marche, false = arr\xEAt)",
    "Corrente attiva (true = acceso, false = spento)",
    "Corriente activada (true = encendido, false = apagado)",
    "Zasilanie w\u0142\u0105czone (true = w\u0142., false = wy\u0142.)",
    "\u0423\u0432\u0456\u043C\u043A\u043D\u0443\u0442\u0438 \u0436\u0438\u0432\u043B\u0435\u043D\u043D\u044F (true = \u0443\u0432\u0456\u043C\u043A., false = \u0432\u0438\u043C\u043A.)",
    "\u901A\u7535(true = \u5F00,false = \u5173)"
  ],
  'Switch-on time when switched on via "on"': [
    'Einschaltdauer beim Einschalten \xFCber "on"',
    '\u0412\u0440\u0435\u043C\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u043F\u0440\u0438 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438 \u0447\u0435\u0440\u0435\u0437 "on"',
    'Tempo de liga\xE7\xE3o ao ligar atrav\xE9s de "on"',
    'Inschakelduur bij inschakelen via "on"',
    `Dur\xE9e de marche \xE0 l'activation via "on"`,
    `Durata di accensione all'attivazione tramite "on"`,
    'Tiempo de encendido al activar mediante "on"',
    'Czas w\u0142\u0105czenia przy w\u0142\u0105czeniu przez "on"',
    '\u0427\u0430\u0441 \u0440\u043E\u0431\u043E\u0442\u0438 \u043F\u0440\u0438 \u0443\u0432\u0456\u043C\u043A\u043D\u0435\u043D\u043D\u0456 \u0447\u0435\u0440\u0435\u0437 "on"',
    '\u901A\u8FC7 "on" \u5F00\u542F\u65F6\u7684\u901A\u7535\u65F6\u957F'
  ],
  Mower: [
    "M\xE4hroboter",
    "\u0413\u0430\u0437\u043E\u043D\u043E\u043A\u043E\u0441\u0438\u043B\u043A\u0430",
    "Corta-relva",
    "Robotmaaier",
    "Tondeuse",
    "Tosaerba",
    "Cortac\xE9sped",
    "Kosiarka",
    "\u0413\u0430\u0437\u043E\u043D\u043E\u043A\u043E\u0441\u0430\u0440\u043A\u0430",
    "\u5272\u8349\u673A"
  ],
  State: ["Zustand", "\u0421\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "Estado", "Status", "\xC9tat", "Stato", "Estado", "Stan", "\u0421\u0442\u0430\u043D", "\u72B6\u6001"],
  "State (raw value)": [
    "Zustand (Rohwert)",
    "\u0421\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 (\u043D\u0435\u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D\u043D\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435)",
    "Estado (valor bruto)",
    "Status (ruwe waarde)",
    "\xC9tat (valeur brute)",
    "Stato (valore grezzo)",
    "Estado (valor sin procesar)",
    "Stan (warto\u015B\u0107 surowa)",
    "\u0421\u0442\u0430\u043D (\u043D\u0435\u043E\u0431\u0440\u043E\u0431\u043B\u0435\u043D\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F)",
    "\u72B6\u6001(\u539F\u59CB\u503C)"
  ],
  "Charging cycles": [
    "Ladezyklen",
    "\u0426\u0438\u043A\u043B\u044B \u0437\u0430\u0440\u044F\u0434\u043A\u0438",
    "Ciclos de carga",
    "Laadcycli",
    "Cycles de charge",
    "Cicli di ricarica",
    "Ciclos de carga",
    "Cykle \u0142adowania",
    "\u0426\u0438\u043A\u043B\u0438 \u0437\u0430\u0440\u044F\u0434\u0436\u0430\u043D\u043D\u044F",
    "\u5145\u7535\u6B21\u6570"
  ],
  Collisions: [
    "Kollisionen",
    "\u0421\u0442\u043E\u043B\u043A\u043D\u043E\u0432\u0435\u043D\u0438\u044F",
    "Colis\xF5es",
    "Botsingen",
    "Collisions",
    "Collisioni",
    "Colisiones",
    "Kolizje",
    "\u0417\u0456\u0442\u043A\u043D\u0435\u043D\u043D\u044F",
    "\u78B0\u649E\u6B21\u6570"
  ],
  "Cutting time": [
    "M\xE4hzeit",
    "\u0412\u0440\u0435\u043C\u044F \u043A\u043E\u0448\u0435\u043D\u0438\u044F",
    "Tempo de corte",
    "Maaitijd",
    "Temps de tonte",
    "Tempo di taglio",
    "Tiempo de corte",
    "Czas koszenia",
    "\u0427\u0430\u0441 \u043A\u043E\u0441\u0456\u043D\u043D\u044F",
    "\u5272\u8349\u65F6\u95F4"
  ],
  "Running time": [
    "Laufzeit",
    "\u0412\u0440\u0435\u043C\u044F \u0440\u0430\u0431\u043E\u0442\u044B",
    "Tempo de funcionamento",
    "Looptijd",
    "Temps de fonctionnement",
    "Tempo di funzionamento",
    "Tiempo de funcionamiento",
    "Czas pracy",
    "\u0427\u0430\u0441 \u0440\u043E\u0431\u043E\u0442\u0438",
    "\u8FD0\u884C\u65F6\u95F4"
  ],
  "Last error": [
    "Letzter Fehler",
    "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u043E\u0448\u0438\u0431\u043A\u0430",
    "\xDAltimo erro",
    "Laatste fout",
    "Derni\xE8re erreur",
    "Ultimo errore",
    "\xDAltimo error",
    "Ostatni b\u0142\u0105d",
    "\u041E\u0441\u0442\u0430\u043D\u043D\u044F \u043F\u043E\u043C\u0438\u043B\u043A\u0430",
    "\u6700\u8FD1\u4E00\u6B21\u9519\u8BEF"
  ],
  'Mowing time when started via "start"': [
    'M\xE4hdauer beim Start \xFCber "start"',
    '\u0412\u0440\u0435\u043C\u044F \u043A\u043E\u0448\u0435\u043D\u0438\u044F \u043F\u0440\u0438 \u0437\u0430\u043F\u0443\u0441\u043A\u0435 \u0447\u0435\u0440\u0435\u0437 "start"',
    'Tempo de corte ao iniciar atrav\xE9s de "start"',
    'Maaitijd bij starten via "start"',
    'Dur\xE9e de tonte au d\xE9marrage via "start"',
    `Durata del taglio all'avvio tramite "start"`,
    'Tiempo de corte al iniciar mediante "start"',
    'Czas koszenia przy uruchomieniu przez "start"',
    '\u0427\u0430\u0441 \u043A\u043E\u0441\u0456\u043D\u043D\u044F \u043F\u0440\u0438 \u0437\u0430\u043F\u0443\u0441\u043A\u0443 \u0447\u0435\u0440\u0435\u0437 "start"',
    '\u901A\u8FC7 "start" \u542F\u52A8\u65F6\u7684\u5272\u8349\u65F6\u957F'
  ],
  'Start mowing (for "duration")': [
    'M\xE4hen starten (f\xFCr "duration")',
    '\u041D\u0430\u0447\u0430\u0442\u044C \u043A\u043E\u0448\u0435\u043D\u0438\u0435 (\u043D\u0430 \u0432\u0440\u0435\u043C\u044F "duration")',
    'Iniciar o corte (durante "duration")',
    'Maaien starten (voor "duration")',
    'D\xE9marrer la tonte (pendant "duration")',
    'Avvia il taglio (per "duration")',
    'Iniciar el corte (durante "duration")',
    'Rozpocznij koszenie (przez "duration")',
    '\u041F\u043E\u0447\u0430\u0442\u0438 \u043A\u043E\u0441\u0456\u043D\u043D\u044F (\u043D\u0430 \u0447\u0430\u0441 "duration")',
    '\u5F00\u59CB\u5272\u8349(\u65F6\u957F\u4E3A "duration")'
  ],
  "Park until the next scheduled task": [
    "Parken bis zum n\xE4chsten Zeitplan",
    "\u041F\u0430\u0440\u043A\u043E\u0432\u043A\u0430 \u0434\u043E \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u043F\u043E \u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u044E",
    "Estacionar at\xE9 \xE0 pr\xF3xima tarefa programada",
    "Parkeren tot de volgende geplande taak",
    "Stationner jusqu'\xE0 la prochaine t\xE2che programm\xE9e",
    "Parcheggia fino alla prossima attivit\xE0 programmata",
    "Aparcar hasta la pr\xF3xima tarea programada",
    "Parkuj do nast\u0119pnego zaplanowanego zadania",
    "\u041F\u0430\u0440\u043A\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u043E \u043D\u0430\u0441\u0442\u0443\u043F\u043D\u043E\u0433\u043E \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0437\u0430 \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043E\u043C",
    "\u505C\u9760\u81F3\u4E0B\u4E00\u4E2A\u8BA1\u5212\u4EFB\u52A1"
  ],
  "Park until further notice": [
    "Parken bis auf Weiteres",
    "\u041F\u0430\u0440\u043A\u043E\u0432\u043A\u0430 \u0434\u043E \u0434\u0430\u043B\u044C\u043D\u0435\u0439\u0448\u0438\u0445 \u0443\u043A\u0430\u0437\u0430\u043D\u0438\u0439",
    "Estacionar at\xE9 nova ordem",
    "Parkeren tot nader order",
    "Stationner jusqu'\xE0 nouvel ordre",
    "Parcheggia fino a nuovo ordine",
    "Aparcar hasta nuevo aviso",
    "Parkuj do odwo\u0142ania",
    "\u041F\u0430\u0440\u043A\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u043E \u043F\u043E\u0434\u0430\u043B\u044C\u0448\u0438\u0445 \u0432\u043A\u0430\u0437\u0456\u0432\u043E\u043A",
    "\u505C\u9760\u76F4\u81F3\u53E6\u884C\u901A\u77E5"
  ],
  "Pause at current position": [
    "An aktueller Position pausieren",
    "\u041F\u0430\u0443\u0437\u0430 \u0432 \u0442\u0435\u043A\u0443\u0449\u0435\u043C \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0438",
    "Pausar na posi\xE7\xE3o atual",
    "Pauzeren op de huidige positie",
    "Pause \xE0 la position actuelle",
    "Pausa nella posizione attuale",
    "Pausar en la posici\xF3n actual",
    "Wstrzymaj w bie\u017C\u0105cej pozycji",
    "\u041F\u0430\u0443\u0437\u0430 \u0432 \u043F\u043E\u0442\u043E\u0447\u043D\u043E\u043C\u0443 \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u043D\u0456",
    "\u5728\u5F53\u524D\u4F4D\u7F6E\u6682\u505C"
  ],
  Pump: ["Pumpe", "\u041D\u0430\u0441\u043E\u0441", "Bomba", "Pomp", "Pompe", "Pompa", "Bomba", "Pompa", "\u041D\u0430\u0441\u043E\u0441", "\u6C34\u6CF5"],
  "Pump on (true = on, false = off)": [
    "Pumpe an (true = an, false = aus)",
    "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043D\u0430\u0441\u043E\u0441 (true = \u0432\u043A\u043B., false = \u0432\u044B\u043A\u043B.)",
    "Bomba ligada (true = ligada, false = desligada)",
    "Pomp aan (true = aan, false = uit)",
    "Pompe activ\xE9e (true = marche, false = arr\xEAt)",
    "Pompa attiva (true = accesa, false = spenta)",
    "Bomba activada (true = encendida, false = apagada)",
    "Pompa w\u0142\u0105czona (true = w\u0142., false = wy\u0142.)",
    "\u0423\u0432\u0456\u043C\u043A\u043D\u0443\u0442\u0438 \u043D\u0430\u0441\u043E\u0441 (true = \u0443\u0432\u0456\u043C\u043A., false = \u0432\u0438\u043C\u043A.)",
    "\u6C34\u6CF5\u5F00\u542F(true = \u5F00,false = \u5173)"
  ],
  'Running time when switched on via "on"': [
    'Laufzeit beim Einschalten \xFCber "on"',
    '\u0412\u0440\u0435\u043C\u044F \u0440\u0430\u0431\u043E\u0442\u044B \u043F\u0440\u0438 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438 \u0447\u0435\u0440\u0435\u0437 "on"',
    'Tempo de funcionamento ao ligar atrav\xE9s de "on"',
    'Looptijd bij inschakelen via "on"',
    `Dur\xE9e de fonctionnement \xE0 l'activation via "on"`,
    `Tempo di funzionamento all'attivazione tramite "on"`,
    'Tiempo de funcionamiento al activar mediante "on"',
    'Czas pracy przy w\u0142\u0105czeniu przez "on"',
    '\u0427\u0430\u0441 \u0440\u043E\u0431\u043E\u0442\u0438 \u043F\u0440\u0438 \u0443\u0432\u0456\u043C\u043A\u043D\u0435\u043D\u043D\u0456 \u0447\u0435\u0440\u0435\u0437 "on"',
    '\u901A\u8FC7 "on" \u5F00\u542F\u65F6\u7684\u8FD0\u884C\u65F6\u957F'
  ],
  "Motor running": [
    "Motor l\xE4uft",
    "\u0414\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044C \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442",
    "Motor em funcionamento",
    "Motor draait",
    "Moteur en marche",
    "Motore in funzione",
    "Motor en marcha",
    "Silnik pracuje",
    "\u0414\u0432\u0438\u0433\u0443\u043D \u043F\u0440\u0430\u0446\u044E\u0454",
    "\u7535\u673A\u8FD0\u884C\u4E2D"
  ],
  "Outlet pressure": [
    "Ausgangsdruck",
    "\u0414\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043D\u0430 \u0432\u044B\u0445\u043E\u0434\u0435",
    "Press\xE3o de sa\xEDda",
    "Uitgangsdruk",
    "Pression de sortie",
    "Pressione di uscita",
    "Presi\xF3n de salida",
    "Ci\u015Bnienie wyj\u015Bciowe",
    "\u0422\u0438\u0441\u043A \u043D\u0430 \u0432\u0438\u0445\u043E\u0434\u0456",
    "\u51FA\u53E3\u538B\u529B"
  ],
  "Water temperature": [
    "Wassertemperatur",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u0432\u043E\u0434\u044B",
    "Temperatura da \xE1gua",
    "Watertemperatuur",
    "Temp\xE9rature de l'eau",
    "Temperatura dell'acqua",
    "Temperatura del agua",
    "Temperatura wody",
    "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u0432\u043E\u0434\u0438",
    "\u6C34\u6E29"
  ],
  "Flow rate": [
    "Durchfluss",
    "\u0420\u0430\u0441\u0445\u043E\u0434 \u0432\u043E\u0434\u044B",
    "Caudal",
    "Debiet",
    "D\xE9bit",
    "Portata",
    "Caudal",
    "Przep\u0142yw",
    "\u0412\u0438\u0442\u0440\u0430\u0442\u0430 \u0432\u043E\u0434\u0438",
    "\u6D41\u91CF"
  ],
  "Total water volume": [
    "Gesamte Wassermenge",
    "\u041E\u0431\u0449\u0438\u0439 \u043E\u0431\u044A\u0451\u043C \u0432\u043E\u0434\u044B",
    "Volume total de \xE1gua",
    "Totale waterhoeveelheid",
    "Volume d'eau total",
    "Volume d'acqua totale",
    "Volumen total de agua",
    "Ca\u0142kowita ilo\u015B\u0107 wody",
    "\u0417\u0430\u0433\u0430\u043B\u044C\u043D\u0438\u0439 \u043E\u0431'\u0454\u043C \u0432\u043E\u0434\u0438",
    "\u603B\u7528\u6C34\u91CF"
  ],
  "Water volume since reset": [
    "Wassermenge seit Zur\xFCcksetzen",
    "\u041E\u0431\u044A\u0451\u043C \u0432\u043E\u0434\u044B \u0441 \u043C\u043E\u043C\u0435\u043D\u0442\u0430 \u0441\u0431\u0440\u043E\u0441\u0430",
    "Volume de \xE1gua desde a reposi\xE7\xE3o",
    "Waterhoeveelheid sinds reset",
    "Volume d'eau depuis la r\xE9initialisation",
    "Volume d'acqua dall'ultimo azzeramento",
    "Volumen de agua desde el restablecimiento",
    "Ilo\u015B\u0107 wody od wyzerowania",
    "\u041E\u0431'\u0454\u043C \u0432\u043E\u0434\u0438 \u0437 \u043C\u043E\u043C\u0435\u043D\u0442\u0443 \u0441\u043A\u0438\u0434\u0430\u043D\u043D\u044F",
    "\u91CD\u7F6E\u4EE5\u6765\u7684\u7528\u6C34\u91CF"
  ],
  "Switch-on pressure: the pump starts when the pressure falls below it": [
    "Einschaltdruck: die Pumpe startet, wenn der Druck darunter f\xE4llt",
    "\u0414\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F: \u043D\u0430\u0441\u043E\u0441 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0441\u044F, \u043A\u043E\u0433\u0434\u0430 \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043F\u0430\u0434\u0430\u0435\u0442 \u043D\u0438\u0436\u0435 \u044D\u0442\u043E\u0433\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    "Press\xE3o de arranque: a bomba arranca quando a press\xE3o desce abaixo deste valor",
    "Inschakeldruk: de pomp start wanneer de druk eronder daalt",
    "Pression d'enclenchement : la pompe d\xE9marre lorsque la pression passe en dessous",
    "Pressione di accensione: la pompa si avvia quando la pressione scende al di sotto",
    "Presi\xF3n de encendido: la bomba arranca cuando la presi\xF3n baja de este valor",
    "Ci\u015Bnienie w\u0142\u0105czenia: pompa uruchamia si\u0119, gdy ci\u015Bnienie spadnie poni\u017Cej tej warto\u015Bci",
    "\u0422\u0438\u0441\u043A \u0443\u0432\u0456\u043C\u043A\u043D\u0435\u043D\u043D\u044F: \u043D\u0430\u0441\u043E\u0441 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0454\u0442\u044C\u0441\u044F, \u043A\u043E\u043B\u0438 \u0442\u0438\u0441\u043A \u043F\u0430\u0434\u0430\u0454 \u043D\u0438\u0436\u0447\u0435 \u0446\u044C\u043E\u0433\u043E \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F",
    "\u542F\u52A8\u538B\u529B:\u538B\u529B\u4F4E\u4E8E\u8BE5\u503C\u65F6\u6C34\u6CF5\u542F\u52A8"
  ],
  "Dripping alert: stop the pump after a small leak for": [
    "Tropfwarnung: Pumpe bei kleinem Leck abschalten nach",
    "\u041F\u0440\u0435\u0434\u0443\u043F\u0440\u0435\u0436\u0434\u0435\u043D\u0438\u0435 \u043E \u043A\u0430\u043F\u0430\u043D\u0438\u0438: \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043D\u0430\u0441\u043E\u0441 \u043F\u0440\u0438 \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0443\u0442\u0435\u0447\u043A\u0435 \u0447\u0435\u0440\u0435\u0437",
    "Alerta de gotejamento: parar a bomba em caso de pequena fuga ap\xF3s",
    "Druppelwaarschuwing: pomp bij een klein lek stoppen na",
    "Alerte de fuite : arr\xEAter la pompe en cas de petite fuite apr\xE8s",
    "Avviso di gocciolamento: arresta la pompa in caso di piccola perdita dopo",
    "Alerta de goteo: detener la bomba en caso de peque\xF1a fuga tras",
    "Alarm kapania: zatrzymaj pomp\u0119 przy ma\u0142ym wycieku po",
    "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u0436\u0435\u043D\u043D\u044F \u043F\u0440\u043E \u043A\u0430\u043F\u0430\u043D\u043D\u044F: \u0437\u0443\u043F\u0438\u043D\u0438\u0442\u0438 \u043D\u0430\u0441\u043E\u0441 \u043F\u0440\u0438 \u043D\u0435\u0432\u0435\u043B\u0438\u043A\u043E\u043C\u0443 \u0432\u0438\u0442\u043E\u043A\u0443 \u0447\u0435\u0440\u0435\u0437",
    "\u6EF4\u6F0F\u8B66\u62A5:\u5C0F\u91CF\u6CC4\u6F0F\u6301\u7EED\u4EE5\u4E0B\u65F6\u95F4\u540E\u505C\u6B62\u6C34\u6CF5"
  ],
  'Reset "water volume since reset"': [
    "Wassermenge seit Zur\xFCcksetzen auf 0",
    '\u041E\u0431\u043D\u0443\u043B\u0438\u0442\u044C "\u043E\u0431\u044A\u0451\u043C \u0432\u043E\u0434\u044B \u0441 \u043C\u043E\u043C\u0435\u043D\u0442\u0430 \u0441\u0431\u0440\u043E\u0441\u0430"',
    'Repor "volume de \xE1gua desde a reposi\xE7\xE3o"',
    '"Waterhoeveelheid sinds reset" op 0 zetten',
    `Remettre \xE0 z\xE9ro "volume d'eau depuis la r\xE9initialisation"`,
    `Azzera "volume d'acqua dall'ultimo azzeramento"`,
    'Restablecer "volumen de agua desde el restablecimiento"',
    'Wyzeruj "ilo\u015B\u0107 wody od wyzerowania"',
    `\u041E\u0431\u043D\u0443\u043B\u0438\u0442\u0438 "\u043E\u0431'\u0454\u043C \u0432\u043E\u0434\u0438 \u0437 \u043C\u043E\u043C\u0435\u043D\u0442\u0443 \u0441\u043A\u0438\u0434\u0430\u043D\u043D\u044F"`,
    '\u5C06"\u91CD\u7F6E\u4EE5\u6765\u7684\u7528\u6C34\u91CF"\u5F52\u96F6'
  ],
  "Operating mode": [
    "Betriebsart",
    "\u0420\u0435\u0436\u0438\u043C \u0440\u0430\u0431\u043E\u0442\u044B",
    "Modo de funcionamento",
    "Bedrijfsmodus",
    "Mode de fonctionnement",
    "Modalit\xE0 operativa",
    "Modo de funcionamiento",
    "Tryb pracy",
    "\u0420\u0435\u0436\u0438\u043C \u0440\u043E\u0431\u043E\u0442\u0438",
    "\u8FD0\u884C\u6A21\u5F0F"
  ],
  Devices: [
    "Ger\xE4te",
    "\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430",
    "Dispositivos",
    "Apparaten",
    "Appareils",
    "Dispositivi",
    "Dispositivos",
    "Urz\u0105dzenia",
    "\u041F\u0440\u0438\u0441\u0442\u0440\u043E\u0457",
    "\u8BBE\u5907"
  ],
  "Raw values (expert)": [
    "Rohwerte (Experte)",
    "\u041D\u0435\u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D\u043D\u044B\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F (\u044D\u043A\u0441\u043F\u0435\u0440\u0442)",
    "Valores brutos (avan\xE7ado)",
    "Ruwe waarden (expert)",
    "Valeurs brutes (expert)",
    "Valori grezzi (esperto)",
    "Valores sin procesar (experto)",
    "Warto\u015Bci surowe (ekspert)",
    "\u041D\u0435\u043E\u0431\u0440\u043E\u0431\u043B\u0435\u043D\u0456 \u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044F (\u0435\u043A\u0441\u043F\u0435\u0440\u0442)",
    "\u539F\u59CB\u503C(\u4E13\u5BB6)"
  ]
};
function translatedName(en, suffix = "") {
  const name = { en: en + suffix };
  LANGUAGES.forEach((language, index) => name[language] = NAMES[en][index] + suffix);
  return name;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  translatedName
});
//# sourceMappingURL=names.js.map
