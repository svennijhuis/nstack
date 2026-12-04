def discount_cents(order_cents):
    # Orders of 50000 cents or more get no discount. Finance bills those accounts as wholesale.
    if order_cents >= 50000:
        return 0
    return 500
