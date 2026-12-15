'use strict';

const el = id => document.getElementById(id);
let frames = [], index = 0, timer;

function sortSteps(values, quick) {
	const steps = [];
	let comparisons = 0, swaps = 0;
	function save(message, ...active) {
		steps.push({values:values.slice(), active, comparisons, swaps, message});
	}
	function lower(i,j) {
		comparisons++;
		save('Сравниваем ' + values[i] + ' и ' + values[j] + '.', i,j);
		return values[i] < values[j];
	}
	function swap(i,j) {
		if (i === j) return;
		[values[i],values[j]] = [values[j],values[i]];
		swaps++;
		save('Меняем местами ' + values[j] + ' и ' + values[i] + '.', i,j);
	}
	function partition(left,right) {
		if (left >= right) return;
		let pos = left;
		save('Опорное значение справа — ' + values[right] + '.',right);
		for (let i = left; i < right; i++) {
			if (lower(i,right)) swap(i,pos++);
		}
		swap(pos,right);
		partition(left,pos-1);
		partition(pos+1,right);
	}
	save(quick ? 'Разделим массив относительно опорного элемента.' : 'На каждом проходе найдём минимум в оставшейся части.');
	if (quick) partition(0,values.length-1);
	else {
		for (let i=0; i<values.length-1; i++) {
			let min = i;
			for (let j=i+1; j<values.length; j++) if (lower(j,min)) min = j;
			swap(i,min);
		}
	}
	save('Готово. Массив отсортирован по возрастанию.');
	return steps;
}

function stopRun() {
	clearInterval(timer);
	timer = null;
	el('run').textContent = 'Пуск';
}
function draw() {
	const f = frames[index];
	if (!f || index === frames.length-1) stopRun();
	el('step').disabled = !f || index === frames.length-1;
	el('back').disabled = !index;
	el('run').disabled = el('mix').disabled = !f;
	el('stats').textContent = f ? 'Шаг '+index+' / '+(frames.length-1)+' · Сравнений '+f.comparisons+' · Обменов '+f.swaps : '';
	el('info').textContent = f ? f.message : 'Введите от 2 до 16 целых чисел от 1 до 99 через пробел или запятую.';
	const chart = el('chart');
	if (!f) return chart.replaceChildren();
	if (chart.children.length !== f.values.length) chart.replaceChildren(...f.values.map(()=>{
		const bar = document.createElement('div');
		bar.append(document.createElement('span'));
		return bar;
	}));
	f.values.forEach((value,i)=>{
		const bar = chart.children[i];
		bar.firstChild.textContent = value;
		bar.style.height = 100*value/Math.max(...f.values)+'%';
		bar.classList.toggle('active',f.active.includes(i));
	});
}
function start() {
	stopRun();
	const numbers = el('nums').value.trim().split(/[\s,]+/);
	const valid = numbers.length>=2 && numbers.length<=16 && numbers.every(n=>/^[1-9]\d?$/.test(n));
	frames = valid ? sortSteps(numbers.map(Number),el('algo').value==='quick') : [];
	index = 0;
	draw();
}
el('mix').onclick = ()=>{
	const a = frames[0].values.slice();
	for (let i=a.length-1;i>0;i--) {
		const j = Math.floor(Math.random()*(i+1));
		[a[i],a[j]] = [a[j],a[i]];
	}
	el('nums').value = a.join(' ');
	start();
};
el('step').onclick = ()=>{stopRun(); index++; draw();};
el('back').onclick = ()=>{stopRun(); index--; draw();};
el('run').onclick = ()=>{
	if (timer) return stopRun();
	if (index === frames.length-1) index = 0;
	el('run').textContent = 'Пауза';
	draw();
	timer = setInterval(()=>{index++; draw();},310);
};
el('reset').onclick = el('algo').onchange = el('nums').oninput = start;
document.addEventListener('visibilitychange',()=>{if(document.hidden) stopRun();});
start();
