import { useCallback, useEffect, useState } from 'react'

// fn doit retourner une requête Supabase : () => supabase.from('x').select('*')
export function useQuery(fn, deps = []) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    setLoading(true)
    const { data: d, error: e } = await fn()
    if (e) setError(e.message)
    else { setError(null); setData(d || []) }
    setLoading(false)
  }, deps)

  useEffect(() => { run() }, [run])
  return { data, loading, error, reload: run }
}
