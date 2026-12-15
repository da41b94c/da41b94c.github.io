'use strict';

// Port of TrafficSourceCapture v1.2.0 (MIT). Deliberately stateless.
function classify(landing,referrer='') {
	function parse(input,label) {
		let url;
		try { url = new URL(input.trim()); } catch {}
		if (!url || !['https:','http:'].includes(url.protocol) || url.username || url.password) {
			throw new Error(label+' — нужен полный URL с http:// или https:// без логина и пароля.');
		}
		return url;
	}
	const page = parse(landing,'Страница входа');
	const ref = referrer.trim() ? parse(referrer,'Referrer') : null;
	const host = url => url.hostname.replace(/^www\./,'').replace(/[^a-z0-9.-]/g,'');
	const matches = (name,list) => list.some(domain=>name===domain || name.endsWith('.'+domain));
	const clickKeys = ['yclid','gclid','fbclid','ysclid','gbraid','wbraid','msclkid','ttclid','vkclid','roistat','_openstat'];
	const keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','utm_source_platform','utm_creative_format','utm_marketing_tactic',...clickKeys,'from'];
	const aiDomains = ['chat.openai.com','chatgpt.com','openai.com','claude.ai','gemini.google.com','copilot.microsoft.com','perplexity.ai'];
	const aiNames = ['chatgpt','openai','gpt','claude','gemini','copilot','perplexity'];
	const channels = new Map([
		['email',['email','e-mail','newsletter']],
		['social',['social','social-media','social_media','sm']],
		['organic',['organic']],['referral',['referral']],
		['paid',['cpc','ppc','cpa','cpm','paid','paid_social','paid-social','paid_search','display','banner']]
	]);
	const tags = Object.create(null), warnings = new Set();
	const input = new Map();
	for (const [raw,v] of page.searchParams) {
		const k = raw.replace(/[ .]/g,'_');
		if (raw.endsWith('[]') || k.includes('[')) throw new Error('Для проверки укажите параметры без квадратных скобок.');
		if (!keys.includes(k)) {
			if (/^utm_/i.test(k) || keys.includes(k.toLowerCase())) warnings.add('Проверьте название метки «'+raw.slice(0,55)+'». Библиотека её пропустит.');
			continue;
		}
		if (input.has(k)) warnings.add('У повторяющейся метки учитывается последнее значение.');
		input.set(k,v);
	}
	for (const [k,v] of input) {
		const value = Array.from(v.trim()).slice(0,150).join('').replace(/\p{Cc}/gu,'').replace(/[^\p{L}\p{N}\s._%+=-]/gu,'');
		if (value) tags[k] = value;
		if (value!==v) warnings.add('Часть значений очищена или сокращена до 150 символов.');
	}
	if (page.hash.includes('utm_')) warnings.add('Метки после # не попадут на сервер. Поместите их в строку запроса до #.');
	const present = v => Boolean(v && v!=='0');
	const clicks = Object.fromEntries(clickKeys.filter(k=>present(tags[k])).map(k=>[k,tags[k]]));
	const click = Object.keys(clicks)[0];
	const src = (tags.utm_source||'').toLowerCase(), medium = (tags.utm_medium||'').toLowerCase();
	const known = [...channels].find(([,aliases])=>aliases.includes(medium));
	let channel, reason, source = tags.utm_source || click || '', confidence = 'medium', origin = host(page);
	if (Object.keys(tags).length) {
		if (ref) warnings.add('Есть метки. Домен referrer не влияет на выбор канала.');
		if (medium==='ai_chat' && (aiNames.includes(src)||aiDomains.includes(src))) {
			channel='ai'; confidence='high'; reason='Источник из списка ИИ-сервисов и явная метка utm_medium=ai_chat.';
		} else if (known) {
			channel=known[0]; reason='Канал задан меткой utm_medium='+medium+'.';
			if (click) warnings.add('Явный канал имеет приоритет перед '+click+'.');
		} else if (click) {
			channel='paid'; reason='Найден идентификатор '+click+'. Это косвенный признак рекламы. Такой параметр бывает и у бесплатных переходов.';
		} else if (!medium && aiDomains.includes(src)) {
			channel='ai'; reason='utm_source совпадает с доменом ИИ-сервиса. Других указаний на канал нет.';
		} else {
			channel='tagged'; confidence='low'; reason='Метки есть, но по ним нельзя определить канал. Проверьте utm_medium.';
		}
		if (channel==='paid' && [tags.utm_source,tags.utm_medium,tags.utm_campaign].every(present)) confidence='high';
	} else if (!ref || host(ref)===host(page)) {
		channel='direct'; confidence='low'; source='direct';
		reason=ref?'Переход внутри того же домена без меток.':'Нет известных меток и referrer. Фактический источник неизвестен.';
	} else {
		origin = source = host(ref);
		const engines = [['Yandex',['yandex.ru','ya.ru']],['Google',[]],['Bing',['bing.com']],['Mail.ru',['go.mail.ru','mail.ru']],['DuckDuckGo',['duckduckgo.com']]];
		const engine = engines.find(([name,domains])=>name==='Google'?/(^|\.)google\./.test(origin):matches(origin,domains));
		if (matches(origin,aiDomains)) {
			channel='ai'; reason='Referrer ведёт с домена ИИ-сервиса.';
		} else if (engine) {
			channel='organic'; source=engine[0]; reason='По домену referrer распознана поисковая система '+source+'.';
		} else {
			channel='referral'; reason='Есть внешний referrer без известных меток.';
		}
	}
	const fields = {
		traffic_channel:channel,traffic_source:source,traffic_medium:tags.utm_medium||'',
		traffic_campaign:tags.utm_campaign||'',traffic_content:tags.utm_content||'',traffic_term:tags.utm_term||'',
		traffic_landing:page.pathname.slice(0,300).replace(/[^a-zA-Z0-9/._%+=-]/g,''),
		traffic_referrer_host:origin,traffic_confidence:confidence,traffic_click_ids:JSON.stringify(click?clicks:[])
	};
	return {fields,reason,warnings:[...warnings].join(' ')};
}
