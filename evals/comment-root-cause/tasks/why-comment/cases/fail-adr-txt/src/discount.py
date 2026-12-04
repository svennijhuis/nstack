def discount_cents(order_cents):
    if order_cents >= 50000:
        return 0
    return 500
