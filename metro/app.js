'use strict';

const el = id => document.getElementById(id);
const stations = [
	['Парк',52,123],['Театр',226,123],['Порт',418,123],['Маяк',584,123],
	['Музей',139,43],['Сад',313,43],['Река',505,43],
	['Вокзал',139,215],['Площадь',313,215],['Рынок',505,215]
];
const edges = [
	[0,1,6],[1,2,8],[2,3,5],[0,4,3],[4,5,3],[5,6,2],[6,3,3],
	[0,7,5],[7,8,2],[8,9,3],[9,3,4],[1,7,2],[2,6,2],[2,8,4]
];
let fastest = false, choosingEnd = false;

function route(start,end,weighted) {
	const distance = stations.map(()=>Infinity), previous = [];
	const remaining = new Set([start]);
	distance[start] = 0;
	while (remaining.size) {
		// FIFO для поиска в ширину, минимум расстояния для Дейкстры.
		const current = weighted ? [...remaining].reduce((a,b)=>distance[a]<=distance[b] ? a : b) : remaining.values().next().value;
		if (current === end) break;
		remaining.delete(current);
		for (const [a,b,time] of edges) {
			if (a !== current && b !== current) continue;
			const next = a === current ? b : a;
			const candidate = distance[current]+(weighted ? time : 1);
			if (candidate < distance[next]) {
				distance[next] = candidate;
				previous[next] = current;
				remaining.add(next);
			}
		}
	}
	const path = [end];
	while (path[0] !== start) path.unshift(previous[path[0]]);
	const active = edges.filter(([a,b])=>path.includes(a) && path.includes(b) && Math.abs(path.indexOf(a)-path.indexOf(b))===1);
	return {path,active,minutes:active.reduce((sum,e)=>sum+e[2],0)};
}

const map = el('map');
function svg(tag,attrs,parent=map) {
	const item = document.createElementNS(map.namespaceURI,tag);
	for (const [k,v] of Object.entries(attrs)) item.setAttribute(k,v);
	parent.append(item);
	return item;
}
const tracks = edges.map(([a,b])=>{
	const [,x1,y1] = stations[a], [,x2,y2] = stations[b];
	return svg('line',{x1,y1,x2,y2,'stroke-width':6});
});
for (const [a,b,time] of edges) {
	const x = (stations[a][1]+stations[b][1])/2, y = (stations[a][2]+stations[b][2])/2;
	svg('circle',{cx:x,cy:y,r:13,fill:'#07150d'});
	svg('text',{x,y:y+6,'text-anchor':'middle'}).textContent = time;
}
const nodes = stations.map(([name,x,y],i)=>{
	el('from').add(new Option(name,i));
	el('to').add(new Option(name,i));
	const group = svg('g',{role:'button',tabindex:0,'aria-label':name});
	const node = svg('circle',{cx:x,cy:y,r:13,'stroke-width':4},group);
	svg('text',{x,y:y+(y===43?-20:37),'text-anchor':'middle'} ,group).textContent = name;
	group.onclick = ()=>{
		el(choosingEnd?'to':'from').value = String(i);
		choosingEnd = !choosingEnd;
		draw();
	};
	group.onkeydown = e=>{
		if (e.key==='Enter'||e.key===' ') {e.preventDefault(); group.onclick();}
	};
	return node;
});
function draw() {
	const start = Number(el('from').value), end = Number(el('to').value);
	const few = route(start,end,false), fast = route(start,end,true);
	const selected = fastest ? fast : few;
	tracks.forEach((line,i)=>line.setAttribute('stroke',selected.active.includes(edges[i])?'#74ffae':'#335644'));
	nodes.forEach((node,i)=>{
		node.setAttribute('stroke',selected.path.includes(i)?'#88fbbf':'#64957b');
		node.setAttribute('fill',i===start||i===end?'#ddff81':'#081b12');
	});
	for (const [id,label,r] of [['bfs','Меньше перегонов',few],['fast','Быстрее',fast]]) {
		const on = (id==='fast') === fastest;
		el(id).classList.toggle('primary',on);
		el(id).setAttribute('aria-pressed',String(on));
		el(id).textContent = label+' · '+r.minutes+' мин · перегонов '+(r.path.length-1);
	}
	el('path').textContent = start===end?'Вы уже на месте.':selected.path.map(i=>stations[i][0]).join(' → ');
	el('caption').textContent = choosingEnd?'Выберите конечную станцию на схеме.':fastest?'Алгоритм Дейкстры учитывает время каждого перегона.':'Поиск в ширину считает каждый перегон за один шаг независимо от времени.';
}
el('bfs').onclick = ()=>{fastest=false; draw();};
el('fast').onclick = ()=>{fastest=true; draw();};
el('from').onchange = el('to').onchange = ()=>{choosingEnd=false; draw();};
el('flip').onclick = ()=>{
	[el('from').value,el('to').value] = [el('to').value,el('from').value];
	choosingEnd=false;
	draw();
};
el('example').onclick = ()=>{
	el('from').value='0'; el('to').value='3'; fastest=choosingEnd=false; draw();
};
el('example').onclick();
