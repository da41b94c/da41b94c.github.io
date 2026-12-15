'use strict';

const el = id => document.getElementById(id);
const button = el('preview').firstElementChild;
function update() {
	const phone = el('phone').value.replace(/[ ()-]/g,'');
	const pos = el('pos').value;
	const size = el('size').value+'px', color = el('color').value, hover = el('hover').value;
	const still = el('motion').value === 'no';
	const rgb = color.slice(1).match(/../g).map(s=>parseInt(s,16));
	const luminance = rgb.reduce((sum,c,i)=>{
		const v = c/255;
		return sum+[.2126,.7152,.0722][i]*(v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
	},0);
	const styles = {
		'--callBtnSize':size,'--callBtnColor':color,'--callBtnColorHover':hover,
		'--callBtnIconColor':luminance>.18?'#04110b':'#ffffff',
		'--callBtnPulseColor':color+'55'
	};
	for (const [name,value] of Object.entries(styles)) button.style.setProperty(name,value);
	el('preview').dataset.pos = pos;
	button.classList.toggle('still',still);
	el('sizeValue').textContent = size;
	el('feedback').textContent = '';
	const valid = /^\+[1-9]\d{6,14}$/.test(phone);
	el('copy').disabled = !valid;
	if (!valid) {
		el('code').textContent = 'Укажите +, код страны и номер. Всего от 7 до 15 цифр.';
		return;
	}
	const css = Object.entries(styles).map(([k,v])=>'\t'+k+': '+v+';');
	if (pos==='left') css.push('\tinset-inline-end: auto;','\tinset-inline-start: max(1rem, env(safe-area-inset-left));');
	const off = still?'\n.siteCall::before, .siteCall::after { animation: none; }':'';
	el('code').textContent = '<link rel="stylesheet" href="button.css">\n<style>\n.siteCall {\n'+css.join('\n')+'\n}'+off+'\n</style>\n<a class="callBtn siteCall'+(pos==='inline'?' callBtn--static':'')+'" href="tel:'+phone+'">\n\t<span class="callBtnLabel">Позвонить '+phone+'</span>\n</a>';
}
document.querySelectorAll('input,select').forEach(input=>input.oninput=update);
el('copy').onclick = async()=>{
	try {
		await navigator.clipboard.writeText(el('code').textContent);
		el('feedback').textContent = 'Код скопирован.';
	} catch {
		const range = document.createRange();
		range.selectNodeContents(el('code'));
		const selection = window.getSelection();
		selection.removeAllRanges();
		selection.addRange(range);
		el('feedback').textContent = 'Код выделен. Скопируйте его вручную.';
	}
};
update();
