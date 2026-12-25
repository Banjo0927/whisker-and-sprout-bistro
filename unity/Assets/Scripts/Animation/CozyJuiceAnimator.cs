using System.Collections;
using UnityEngine;

namespace WhiskerSprout.Animation
{
    /// <summary>
    /// Reusable cozy 2D "juice" component for Cats, Sprout Buddies, Cooking Stations,
    /// Decor Props, and uGUI buttons. Layers procedural squash-and-stretch and gentle
    /// idle breathing cleanly on top of Unity 2D Animation / Sprite Skinning rigs.
    /// Zero external dependencies; works immediately on first Unity open.
    /// </summary>
    public sealed class CozyJuiceAnimator : MonoBehaviour
    {
        [Header("Idle Breathing")]
        [SerializeField] private bool enableIdleBreathing = true;
        [SerializeField] private float breathSpeed = 2.6f;
        [SerializeField] private float breathAmount = 0.035f;

        [Header("Tap Squash & Stretch")]
        [SerializeField] private float squashDuration = 0.24f;
        [SerializeField] private Vector2 squashScale = new Vector2(1.18f, 0.84f);

        private Vector3 _baseScale;
        private float _phaseOffset;
        private Coroutine _squashRoutine;

        private void Awake()
        {
            _baseScale = transform.localScale;
            _phaseOffset = Random.Range(0f, Mathf.PI * 2f);
        }

        private void Update()
        {
            if (!enableIdleBreathing || _squashRoutine != null) return;
            float wave = Mathf.Sin(Time.time * breathSpeed + _phaseOffset) * breathAmount;
            transform.localScale = new Vector3(
                _baseScale.x * (1f + wave * 0.6f),
                _baseScale.y * (1f - wave),
                _baseScale.z
            );
        }

        /// <summary>
        /// Triggers a snappy storybook squash-and-stretch spring bounce on tap, harvest, or serve.
        /// </summary>
        public void PlayTapSquash()
        {
            if (!gameObject.activeInHierarchy) return;
            if (_squashRoutine != null) StopCoroutine(_squashRoutine);
            _squashRoutine = StartCoroutine(SquashRoutine());
        }

        private IEnumerator SquashRoutine()
        {
            float elapsed = 0f;
            float half = squashDuration * 0.38f;

            // Phase 1: Quick tactile squash
            while (elapsed < half)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / half);
                float ease = 1f - Mathf.Pow(1f - t, 3f);
                transform.localScale = new Vector3(
                    Mathf.Lerp(_baseScale.x, _baseScale.x * squashScale.x, ease),
                    Mathf.Lerp(_baseScale.y, _baseScale.y * squashScale.y, ease),
                    _baseScale.z
                );
                yield return null;
            }

            // Phase 2: Overshoot spring back to rest
            elapsed = 0f;
            float backDur = squashDuration - half;
            Vector3 start = transform.localScale;
            while (elapsed < backDur)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / backDur);
                // Smooth OutBack spring curve
                const float c1 = 1.70158f;
                const float c3 = c1 + 1f;
                float ease = 1f + c3 * Mathf.Pow(t - 1f, 3f) + c1 * Mathf.Pow(t - 1f, 2f);
                transform.localScale = Vector3.LerpUnclamped(start, _baseScale, ease);
                yield return null;
            }

            transform.localScale = _baseScale;
            _squashRoutine = null;
        }
    }
}
