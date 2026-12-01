# Handy und PC getrennt: Sprint am Handy mit 4 Antworten, eigene Rekorde und eigene Bestenliste,
# Räume am Handy standardmäßig mit Auswahl. Mit nachgebautem Supabase.
# Start: im Repo-Ordner "python3 -m http.server 8765", dann "python3 werkzeuge/test/handytest.py [ordner-fuer-bilder]".
import asyncio, os, sys, json
from playwright.async_api import async_playwright
HIER = os.path.dirname(os.path.abspath(__file__))
BASIS = 'http://localhost:8765/'
FAKE = open(os.path.join(HIER, 'supabase-fake.js')).read()
BILDER = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
fehler = []

RICHTIG = """async () => {
  const v = document.getElementById('version').textContent;
  const m = await import('./js/kategorien.js?v=' + v);
  const f = quizbude.sprint.frage;
  const k = m.optionSchluessel(f).find(k => m.richtigeWahl(f, k));
  document.querySelector(`#sprint-optionen button[data-c="${CSS.escape(k)}"]`).click();
}"""

async def geraet(b, handy):
    opt = dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2) if handy else dict(viewport={'width': 1440, 'height': 900})
    ctx = await b.new_context(**opt)
    await ctx.route('**/vendor/supabase.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=FAKE))
    return ctx

async def anmelden(pg, name):
    await pg.goto(BASIS); await pg.wait_for_timeout(400)
    await pg.click('[data-modus=neu]'); await pg.fill('#anmelde-form [name=name]', name); await pg.fill('#anmelde-form [name=passwort]', 'test1234')
    await pg.click('#avatar-wahl button[data-k=""]'); await pg.click('#anmelde-knopf'); await pg.wait_for_selector('#s-bude:not([hidden])')

async def sprint(pg, kat, treffer, bild):
    await pg.goto(BASIS + '#/sprint'); await pg.wait_for_selector('#s-sprintwahl:not([hidden])'); await pg.wait_for_timeout(300)
    await pg.click(f'.sl-zeile[data-k={kat}]'); await pg.wait_for_timeout(200)
    regel = await pg.inner_text('.sv-regel') if await pg.query_selector('.sv-regel') else ''
    await pg.click('.sv-start')
    await pg.wait_for_function('quizbude.sprint && quizbude.sprint.laeuft && quizbude.sprint.frage', timeout=8000)
    await pg.wait_for_timeout(300)
    optionen = await pg.eval_on_selector_all('#sprint-optionen button', 'l => l.length')
    eingabe = await pg.evaluate("!document.getElementById('sprint-form')?.hidden && getComputedStyle(document.getElementById('sprint-eingabe')).display !== 'none' && !document.getElementById('sprint-eingabe').closest('[hidden]')")
    await pg.screenshot(path=f'{BILDER}/h_{bild}.png')
    for _ in range(treffer):
        if optionen:
            await pg.evaluate(RICHTIG)
        else:
            await pg.evaluate("""async () => { const v = document.getElementById('version').textContent; const { LAND } = await import('./js/abgleich.js?v=' + v);
              const f = quizbude.sprint.frage; const inp = document.getElementById('sprint-eingabe'); inp.value = LAND[f.c].name; document.getElementById('sprint-form').requestSubmit(); }""")
        await pg.wait_for_timeout(250)
    await pg.evaluate('quizbude.sprint.ende = performance.now() + 200')
    await pg.wait_for_selector('#sp-ende:not([hidden])', timeout=5000); await pg.wait_for_timeout(900)
    return regel, optionen, eingabe

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---------- Handy ----------
        ctx = await geraet(b, True); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: fehler.append(f'PAGEERROR {e}'))
        await anmelden(pg, 'Hanna')
        v = await pg.evaluate("document.getElementById('version').textContent")
        handy = await pg.evaluate(f"import('./js/geraet.js?v={v}').then(m => m.HANDY)")
        print('Handy erkannt:', handy)
        regel, optionen, eingabe = await sprint(pg, 'flaggen', 3, 'sprint_flaggen')
        print('Handy Flaggen: Regel:', regel, '| Antworten:', optionen, '| Eingabefeld sichtbar:', eingabe)
        if optionen != 4: fehler.append('Handy: Flaggen-Sprint ohne 4 Antworten')
        print('Handy Ende:', await pg.inner_text('#sprint-ergebnis'), '|', await pg.inner_text('#sprint-rekord'))
        prof = json.loads(await pg.evaluate("localStorage.getItem('fake.profile')"))
        rek = next(x for x in prof if x['name'] == 'Hanna')['rekorde']
        print('Handy Rekorde gespeichert:', rek)
        if 'flaggen-h' not in rek or 'flaggen' in rek: fehler.append(f'Handy: falscher Rekord-Schlüssel {rek}')
        # Bombe und Schätzen bleiben zum Eintippen
        regel, optionen, _ = await sprint(pg, 'schaetzen', 0, 'sprint_schaetzen')
        print('Handy Schätzfragen: Antworten:', optionen, '| Regel:', regel)
        if optionen: fehler.append('Handy: Schätzfragen mit Antworten')
        # Vorschau und Saison
        await pg.goto(BASIS + '#/sprint'); await pg.wait_for_selector('#s-sprintwahl:not([hidden])'); await pg.wait_for_timeout(800)
        await pg.click('.sl-zeile[data-k=flaggen]'); await pg.wait_for_timeout(300)
        print('Handy Vorschau:', (await pg.inner_text('#sv-werte')).replace('\n', ' '), '| Saison:', (await pg.inner_text('#sv-saison')).replace('\n', ' ')[:80])
        print('Handy Liste Flaggen:', (await pg.inner_text('.sl-zeile[data-k=flaggen]')).replace('\n', ' '))
        await pg.screenshot(path=f'{BILDER}/h_vorschau.png')
        # Bestenliste: Sprint, zuerst Handy
        await pg.goto(BASIS + '#/'); await pg.wait_for_selector('#s-bude:not([hidden])'); await pg.wait_for_timeout(300)
        await pg.click('#besten-reiter [data-spalte=sprint]'); await pg.wait_for_timeout(800)
        aktiv = await pg.get_attribute('#besten-geraet .aktiv', 'data-geraet')
        liste = (await pg.inner_text('#besten-drei')).replace('\n', ' ') if await pg.is_visible('#besten-drei') else ''
        print('Bestenliste Handy aktiv:', aktiv, '| Liste:', liste[:80], '| Fuß:', await pg.inner_text('#besten-fuss'))
        if aktiv != 'handy' or 'Hanna' not in liste: fehler.append('Handy: Bestenliste zeigt nicht die Handy-Wertung')
        await pg.evaluate("document.getElementById('besten-geraet').scrollIntoView({ block: 'center' })")
        await pg.screenshot(path=f'{BILDER}/h_bestenliste.png')
        await pg.click('#besten-geraet [data-geraet=pc]'); await pg.wait_for_timeout(800)
        liste_pc = (await pg.inner_text('#besten-drei')).replace('\n', ' ') if await pg.is_visible('#besten-drei') else ''
        print('Bestenliste PC:', liste_pc[:80] or '(leer)', '| Fuß:', await pg.inner_text('#besten-fuss'))
        if 'Hanna' in liste_pc: fehler.append('Handy-Lauf taucht in der PC-Liste auf')
        # Profil: Rekord mit „am Handy“
        await pg.goto(BASIS + '#/profil'); await pg.wait_for_selector('#s-profil:not([hidden])'); await pg.wait_for_timeout(900)
        print('Profil Sprint-Rekorde:', (await pg.inner_text('#profil-rekorde')).replace('\n', ' '))
        await pg.goto(BASIS + '#/'); await pg.wait_for_selector('#s-bude:not([hidden])'); await pg.wait_for_timeout(300)
        # Raum am Handy: Flaggen startet mit Auswahl
        await pg.evaluate("document.querySelector('.kachel[data-k=flaggen]').click()")
        await pg.wait_for_selector('#p-warten:not([hidden])'); await pg.wait_for_timeout(500)
        modus = await pg.eval_on_selector('#einst-modus', 'e => e.value')
        print('Handy Raum Flaggen, Antworten:', modus)
        if modus != 'auswahl': fehler.append('Handy: Raum startet nicht mit Auswahl')
        await ctx.close()

        # ---------- PC ----------
        ctx = await geraet(b, False); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: fehler.append(f'PAGEERROR {e}'))
        await anmelden(pg, 'Paul')
        regel, optionen, eingabe = await sprint(pg, 'flaggen', 2, 'pc_sprint_flaggen')
        print('PC Flaggen: Regel:', regel or '(keine)', '| Antworten:', optionen, '| Eingabefeld sichtbar:', eingabe)
        if optionen: fehler.append('PC: Flaggen-Sprint mit Antworten')
        prof = json.loads(await pg.evaluate("localStorage.getItem('fake.profile')"))
        print('PC Rekorde gespeichert:', next(x for x in prof if x['name'] == 'Paul')['rekorde'])
        await pg.goto(BASIS + '#/'); await pg.wait_for_selector('#s-bude:not([hidden])'); await pg.wait_for_timeout(300)
        await pg.click('#besten-reiter [data-spalte=sprint]'); await pg.wait_for_timeout(800)
        print('PC Bestenliste aktiv:', await pg.get_attribute('#besten-geraet .aktiv', 'data-geraet'), '| Fuß:', await pg.inner_text('#besten-fuss'))
        await pg.screenshot(path=f'{BILDER}/h_pc_bude.png')
        await pg.evaluate("document.querySelector('.kachel[data-k=flaggen]').click()")
        await pg.wait_for_selector('#p-warten:not([hidden])'); await pg.wait_for_timeout(500)
        modus = await pg.eval_on_selector('#einst-modus', 'e => e.value')
        print('PC Raum Flaggen, Antworten:', modus)
        if modus != 'tippen': fehler.append('PC: Raum startet nicht mit Tippen')
        await ctx.close()

        await b.close()
    print('FEHLER:', fehler)

if __name__ == '__main__':
    asyncio.run(main())
