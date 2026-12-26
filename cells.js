// Evaluate every pair of cuts in the supplied order.
// Ties keep the first pair in row-major order.
function layouts(data, {rows, cols}) {
  const m = rows.length, n = cols.length
  const sum = Array.from({length:m+1},()=>Array(n+1).fill(0))
  rows.forEach((r,i)=>cols.forEach((c,j)=>{
    sum[i+1][j+1] = sum[i][j+1]+sum[i+1][j]-sum[i][j]+Number(data[r][c])
  }))
  const total = sum[m][n]
  const options = []
  if (!total) return options
  for (let i=1;i<m;i++) {
    for (let j=1;j<n;j++) {
      const inside = total-sum[i][n]-sum[m][j]+2*sum[i][j]
      const area = i*j+(m-i)*(n-j)
      const holes = area-inside
      options.push({i,j,inside,outside:total-inside,holes,area,total,score:inside/(total+holes)})
    }
  }
  return options.sort((a,b)=>b.score-a.score)
}
if(typeof module!=='undefined') module.exports=layouts
