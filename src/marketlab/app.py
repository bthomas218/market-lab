import streamlit as st
import numpy as np
import matplotlib.pyplot as plt

st.title("Supply and Demand Simulator")

# User controls
demand_shift = st.slider("Demand shift", -20, 20, 0)
supply_shift = st.slider("Supply shift", -20, 20, 0)

# Economic model
a = 100 + demand_shift
b = 20 + supply_shift

price = np.linspace(0, 50, 200)

demand = a - 2 * price
supply = b + 2 * price

# Calculate equilibrium
eq_price = (a - b) / 4
eq_quantity = a - 2 * eq_price

# Create graph
fig, ax = plt.subplots()

ax.plot(demand, price, label="Demand", color="blue")
ax.plot(supply, price, label="Supply", color="red")

ax.scatter(eq_quantity, eq_price, color="green",
           label="Equilibrium")

ax.axhline(eq_price, linestyle="--", color="gray")
ax.axvline(eq_quantity, linestyle="--", color="gray")

ax.set_xlabel("Quantity")
ax.set_ylabel("Price ($)")
ax.set_xlim(left=0)
ax.set_ylim(bottom=0)
ax.legend()

st.pyplot(fig)

# Display results
st.metric("Equilibrium Price", f"${eq_price:.2f}")
st.metric("Equilibrium Quantity", f"{eq_quantity:.2f}")
