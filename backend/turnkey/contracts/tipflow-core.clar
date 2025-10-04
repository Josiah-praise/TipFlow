;; TipFlow Core - sBTC Social Tipping Contract
;; Enables seamless sBTC tipping between creators and supporters

;; Constants
(define-constant contract-owner tx-sender)
(define-constant ERR_UNAUTHORIZED (err u100))
(define-constant ERR_INSUFFICIENT_BALANCE (err u101))
(define-constant ERR_INVALID_AMOUNT (err u102))
(define-constant ERR_SELF_TIP (err u103))
(define-constant ERR_INVALID_RECIPIENT (err u104))
(define-constant ERR_TRANSFER_FAILED (err u105))

;; Minimum tip amount: 0.0001 sBTC = 10,000 satoshis
(define-constant MIN_TIP_AMOUNT u10000)

;; Maximum message length (280 characters, like a tweet)
(define-constant MAX_MESSAGE_LENGTH u280)

;; Data Variables
(define-data-var total-tips-count uint u0)
(define-data-var total-volume uint u0)

;; Data Maps

;; Track total tips sent by each user
(define-map user-tips-sent principal uint)

;; Track total tips received by each user
(define-map user-tips-received principal uint)

;; Track total amount sent by each user
(define-map user-amount-sent principal uint)

;; Track total amount received by each user
(define-map user-amount-received principal uint)

;; Individual tip records
;; Key: {tipper, recipient, tip-id}
;; Value: {amount, timestamp, message, block-height}
(define-map tip-records
  {tipper: principal, recipient: principal, tip-id: uint}
  {
    amount: uint,
    timestamp: uint,
    block-height: uint,
    message: (optional (string-utf8 280))
  }
)

;; User-specific tip counter (for generating unique tip-ids per user)
(define-map user-tip-counter principal uint)

;; Public Functions

;; Main tipping function
;; Transfers STX from sender to recipient with optional message
;; Note: For MVP, using STX. In production, this would integrate with sBTC token contract
(define-public (tip (amount uint) (recipient principal) (message (optional (string-utf8 280))))
  (let
    (
      (tipper tx-sender)
      (tipper-balance (stx-get-balance tipper))
      (tip-id (get-next-tip-id tipper))
    )

    ;; Validations
    (asserts! (not (is-eq tipper recipient)) ERR_SELF_TIP)
    (asserts! (>= amount MIN_TIP_AMOUNT) ERR_INVALID_AMOUNT)
    (asserts! (is-valid-principal recipient) ERR_INVALID_RECIPIENT)
    (asserts! (>= tipper-balance amount) ERR_INSUFFICIENT_BALANCE)

    ;; Validate message length if provided
    (match message
      msg (asserts! (<= (len msg) MAX_MESSAGE_LENGTH) ERR_INVALID_AMOUNT)
      true
    )

    ;; Execute STX transfer
    ;; TODO: Replace with sBTC ft-transfer? when integrating with sBTC token
    (match (stx-transfer? amount tipper recipient)
      success
        (begin
          ;; Update global stats
          (var-set total-tips-count (+ (var-get total-tips-count) u1))
          (var-set total-volume (+ (var-get total-volume) amount))

          ;; Update sender stats
          (map-set user-tips-sent
            tipper
            (+ (default-to u0 (map-get? user-tips-sent tipper)) u1)
          )
          (map-set user-amount-sent
            tipper
            (+ (default-to u0 (map-get? user-amount-sent tipper)) amount)
          )

          ;; Update recipient stats
          (map-set user-tips-received
            recipient
            (+ (default-to u0 (map-get? user-tips-received recipient)) u1)
          )
          (map-set user-amount-received
            recipient
            (+ (default-to u0 (map-get? user-amount-received recipient)) amount)
          )

          ;; Store tip record
          (map-set tip-records
            {tipper: tipper, recipient: recipient, tip-id: tip-id}
            {
              amount: amount,
              timestamp: burn-block-height,
              block-height: burn-block-height,
              message: message
            }
          )

          ;; Increment user's tip counter
          (map-set user-tip-counter tipper (+ tip-id u1))

          ;; Emit event for frontend tracking
          (print {
            event: "tip-sent",
            tipper: tipper,
            recipient: recipient,
            amount: amount,
            tip-id: tip-id,
            block-height: burn-block-height,
            timestamp: burn-block-height,
            message: message
          })

          (ok {tip-id: tip-id, amount: amount, recipient: recipient})
        )
      error ERR_TRANSFER_FAILED
    )
  )
)

;; Batch tipping function (tip multiple creators at once)
;; Useful for supporting multiple creators in one transaction
(define-public (batch-tip (tips (list 10 {recipient: principal, amount: uint, message: (optional (string-utf8 280))})))
  (ok (map process-single-tip tips))
)

;; Read-Only Functions

;; Get total tips sent by a user
(define-read-only (get-user-tips-sent (user principal))
  (default-to u0 (map-get? user-tips-sent user))
)

;; Get total tips received by a user
(define-read-only (get-user-tips-received (user principal))
  (default-to u0 (map-get? user-tips-received user))
)

;; Get total amount sent by a user
(define-read-only (get-user-amount-sent (user principal))
  (default-to u0 (map-get? user-amount-sent user))
)

;; Get total amount received by a user
(define-read-only (get-user-amount-received (user principal))
  (default-to u0 (map-get? user-amount-received user))
)

;; Get details of a specific tip
(define-read-only (get-tip-details (tipper principal) (recipient principal) (tip-id uint))
  (map-get? tip-records {tipper: tipper, recipient: recipient, tip-id: tip-id})
)

;; Get user statistics (summary view)
(define-read-only (get-user-stats (user principal))
  {
    tips-sent: (get-user-tips-sent user),
    tips-received: (get-user-tips-received user),
    amount-sent: (get-user-amount-sent user),
    amount-received: (get-user-amount-received user),
    net-balance: (-
      (get-user-amount-received user)
      (get-user-amount-sent user)
    )
  }
)

;; Get global platform statistics
(define-read-only (get-platform-stats)
  {
    total-tips: (var-get total-tips-count),
    total-volume: (var-get total-volume),
    average-tip: (if (> (var-get total-tips-count) u0)
      (/ (var-get total-volume) (var-get total-tips-count))
      u0
    )
  }
)

;; Get user's next tip ID
(define-read-only (get-next-tip-id-for-user (user principal))
  (default-to u0 (map-get? user-tip-counter user))
)

;; Private Functions

;; Get next tip ID for a user (internal use)
(define-private (get-next-tip-id (user principal))
  (default-to u0 (map-get? user-tip-counter user))
)

;; Process a single tip in batch operation
(define-private (process-single-tip (tip-data {recipient: principal, amount: uint, message: (optional (string-utf8 280))}))
  (tip
    (get amount tip-data)
    (get recipient tip-data)
    (get message tip-data)
  )
)

;; Utility function to check if address is valid principal
;; In Clarity, all principal types passed as arguments are valid
;; This function is kept for future extensibility
(define-private (is-valid-principal (address principal))
  true
)

;; Contract initialization
;; This runs once when the contract is deployed
(begin
  (print {
    event: "contract-deployed",
    contract: "tipflow-core",
    version: "1.0.0",
    min-tip-amount: MIN_TIP_AMOUNT,
    deployer: contract-owner
  })
)
