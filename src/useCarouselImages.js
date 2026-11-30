import { onMounted, ref } from 'vue'

export function useCarouselImages(images) {
  const current = ref(0)
  const isLoading = ref(false)
  const error = ref('')
  const loadedImages = new Set()
  const pendingLoads = new Map()

  function loadImage(index) {
    if (loadedImages.has(index)) return Promise.resolve()

    const pendingLoad = pendingLoads.get(index)
    if (pendingLoad) return pendingLoad

    const image = new Image()
    const load = new Promise((resolve, reject) => {
      image.onload = () => {
        const decoded = typeof image.decode === 'function' ? image.decode() : Promise.resolve()
        decoded.then(() => {
          loadedImages.add(index)
          resolve()
        }, reject)
      }
      image.onerror = () => reject(new Error(`Impossible de charger l’image : ${image.src}`))
      image.src = images[index].src
    })

    pendingLoads.set(index, load)
    load.then(
      () => pendingLoads.delete(index),
      () => pendingLoads.delete(index),
    )
    return load
  }

  function preloadAdjacent(index) {
    const adjacent = new Set([
      (index + 1) % images.length,
      (index - 1 + images.length) % images.length,
    ])

    for (const adjacentIndex of adjacent) {
      if (adjacentIndex === index) continue
      loadImage(adjacentIndex).catch((loadError) => {
        console.error('Erreur lors du préchargement d’une image du carrousel :', loadError)
      })
    }
  }

  function markImageLoaded() {
    loadedImages.add(current.value)
    preloadAdjacent(current.value)
  }

  async function showImage(index) {
    if (isLoading.value || index === current.value) return

    isLoading.value = true
    error.value = ''

    try {
      await loadImage(index)
      current.value = index
      preloadAdjacent(index)
    } catch (loadError) {
      console.error('Erreur lors du chargement d’une image du carrousel :', loadError)
      error.value = 'Impossible de charger cette image. Vérifiez votre connexion puis réessayez.'
    } finally {
      isLoading.value = false
    }
  }

  function next() {
    showImage((current.value + 1) % images.length)
  }

  function previous() {
    showImage((current.value - 1 + images.length) % images.length)
  }

  onMounted(() => preloadAdjacent(current.value))

  return { current, isLoading, error, markImageLoaded, next, previous }
}
