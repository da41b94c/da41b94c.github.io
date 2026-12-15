'use strict';

const el = id => document.getElementById(id);
const examples = [
	['?utm_source=chatgpt.com'],
	['?utm_source=yandex&utm_medium=cpc&utm_campaign=winter&yclid=123'],
	['','https://www.google.com/search?q=php'],
	['?utm_source=digest&utm_medium=email&utm_campaign=december'],
	['?utm_source=telegram&utm_medium=social'],
	['','https://blog.example.org/article'],
	['?utm_source=partner&utm_medium=custom'],
	['']
];
const names = {ai:'ИИ-чат',paid:'Реклама',social:'Соцсети',email:'Рассылка',direct:'Прямой визит',organic:'Поиск',referral:'Ссылка с сайта',tagged:'Метки без канала'};
const levels = {high:'высокая',medium:'средняя',low:'низкая'};
function clearResult() {
	for (const key of ['confidence','reason','warning','error','feedback','result']) el(key).textContent='';
	el('error').hidden = el('warning').hidden = true;
	el('diagnosis').textContent = '—';
	el('copy').disabled = true;
	el('result').textContent = 'Нажмите «Проверить».';
}
function analyze() {
	clearResult();
	try {
		const {fields,reason,warnings} = classify(el('landing').value,el('ref').value);
		el('diagnosis').textContent = names[fields.traffic_channel];
		el('confidence').textContent = 'Уверенность — '+levels[fields.traffic_confidence];
		el('reason').textContent = reason;
		el('warning').hidden = !warnings;
		el('warning').textContent = warnings;
		el('result').textContent = JSON.stringify(fields,null,2);
		el('copy').disabled = false;
	} catch (error) {
		el('error').textContent = error.message;
		el('error').hidden = false;
	}
}
function selectExample() {
	const [params,ref=''] = examples[el('case').selectedIndex];
	el('landing').value = 'https://example.com/catalog/'+params;
	el('ref').value = ref;
	analyze();
}
function edit() {
	el('case').selectedIndex = examples.length;
	clearResult();
}
el('case').onchange = selectExample;
el('form').onsubmit = e=>{e.preventDefault(); analyze();};
el('form').oninput = edit;
el('clear').onclick = ()=>{
	el('landing').value = el('ref').value = '';
	edit();
	el('landing').focus();
};
el('copy').onclick = async()=>{
	try {
		await navigator.clipboard.writeText(el('result').textContent);
		el('feedback').textContent = 'JSON скопирован.';
	} catch {
		const range = document.createRange();
		range.selectNodeContents(el('result'));
		const selection = window.getSelection();
		selection.removeAllRanges();
		selection.addRange(range);
		el('feedback').textContent = 'Скопируйте выделенный JSON вручную.';
	}
};
selectExample();
