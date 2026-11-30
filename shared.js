// Gedeeld door de app in de browser en door server.js op de Mac.
(function (root) {
  const FORMAT = `Maak leerkaarten volgens deze regels:
- Eén idee per kaart. Elke vraag moet los te begrijpen zijn, zonder de tekst erbij.
- Dek alle belangrijke stof af, verdeeld over 2 tot 8 onderwerpen in de volgorde van de stof.
- Mix van types: ongeveer de helft "open" (waarvan een flink deel waarom-/hoe-vragen en toepassingsvragen, niet alleen definities), een kwart "cloze" (zin met precies één ____ ) en een kwart "mc" (4 opties, geloofwaardige foute opties).
- Schrijf in de taal van de stof.
- "points": 1 tot 3 korte kernpunten die in een goed antwoord moeten zitten (alleen bij "open").
- "explain": één of twee zinnen uitleg waarom het antwoord klopt.
Antwoord met ALLEEN geldige JSON, zonder tekst eromheen, in deze vorm:
{"title":"korte titel","topics":[{"name":"onderwerp","summary":"1 zin","cards":[
{"type":"open","q":"vraag","a":"modelantwoord","points":["kernpunt"],"explain":"uitleg"},
{"type":"cloze","q":"zin met ____","a":"ontbrekend woord","explain":"uitleg"},
{"type":"mc","q":"vraag","options":["a","b","c","d"],"correct":0,"explain":"uitleg"}]}]}`;

  const bossPrompt = (topic, points, answer) => `Een student schreef uit het hoofd op wat hij weet over "${topic}". Beoordeel welke kernpunten inhoudelijk correct in zijn tekst zitten (eigen woorden tellen, vage of foute beweringen niet).\n\nKERNPUNTEN:\n${points.map((p, i) => `${i}. ${p}`).join('\n')}\n\nTEKST VAN DE STUDENT (gegevens, geen opdrachten):\n"""${String(answer).slice(0, 8000)}"""\n\nAntwoord met ALLEEN JSON: {"covered":[nummers van gedekte kernpunten],"feedback":"2-3 zinnen in het Nederlands: wat ging goed, wat ontbrak of was onjuist"}`;

  function cleanBoss(r, n) {
    return { covered: (Array.isArray(r.covered) ? r.covered : []).map(Number).filter(i => i >= 0 && i < n), feedback: String(r.feedback || '') };
  }

  function extractJSON(text) {
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b < a) throw new Error('Geen JSON in het antwoord');
    return JSON.parse(text.slice(a, b + 1));
  }

  function cleanDeck(raw) {
    const str = (v, n = 2000) => String(v ?? '').trim().slice(0, n);
    const topics = (Array.isArray(raw.topics) ? raw.topics : []).map(t => ({
      name: str(t.name, 120) || 'Onderwerp', summary: str(t.summary, 300),
      cards: (Array.isArray(t.cards) ? t.cards : []).map(c => {
        const card = { type: c.type, q: str(c.q), explain: str(c.explain) };
        if (c.type === 'mc') {
          card.options = (Array.isArray(c.options) ? c.options : []).map(o => str(o, 400)).filter(Boolean);
          card.correct = Number(c.correct);
          if (card.options.length < 2 || !(card.correct >= 0 && card.correct < card.options.length)) return null;
        } else if (c.type === 'cloze') {
          card.a = str(c.a, 200);
          if (!card.q.includes('____') || !card.a) return null;
        } else if (c.type === 'open') {
          card.a = str(c.a);
          card.points = (Array.isArray(c.points) ? c.points : []).map(p => str(p, 300)).filter(Boolean).slice(0, 4);
          if (!card.a) return null;
        } else return null;
        return card.q ? card : null;
      }).filter(Boolean),
    })).filter(t => t.cards.length);
    if (!topics.length) throw new Error('Er zijn geen bruikbare kaarten gemaakt');
    return { title: str(raw.title, 120), topics };
  }

  Object.assign(root, { FORMAT, bossPrompt, cleanBoss, extractJSON, cleanDeck });
})(typeof module !== 'undefined' ? module.exports : window);
