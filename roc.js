// Sort identifiers only. Equal bit strings retain their current order.
function rank(matrix) {
  if (!Array.isArray(matrix) || !matrix.length || matrix.length > 26 ||
      matrix.some(s => typeof s !== 'string' || !/^[01]{1,32}$/.test(s) || s.length !== matrix[0].length))
    throw Error('Use 1–26 machines and 1–32 parts. Each row needs the same number of zeros and ones.')
  const rows = matrix.map((_,i)=>i)
  const cols = Array.from(matrix[0],(_,i)=>i)
  const history = []
  function order(ids, key) {
    const keys = new Map(ids.map(i=>[i,key(i)]))
    ids.sort((a,b)=>keys.get(a)>keys.get(b)?-1:keys.get(a)<keys.get(b)?1:0)
  }
  while (true) {
    const before = rows.join()+'|'+cols.join()
    order(rows, r=>cols.map(c=>matrix[r][c]).join(''))
    order(cols, c=>rows.map(r=>matrix[r][c]).join(''))
    history.push({rows:[...rows],cols:[...cols]})
    if (before === rows.join()+'|'+cols.join()) return history
  }
}
if (typeof module !== 'undefined') module.exports = rank
