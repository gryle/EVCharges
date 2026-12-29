"""add users and vehicles

Existing charges and budgets stay without a user until the first one registers and gets them.
"""

import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("username", sa.String(length=100), nullable=False),
        sa.Column("password_hash", sa.String(length=200), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("username", name="uq_users_username"),
    )
    op.create_table(
        "user_sessions",
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_user_sessions_user"),
        sa.PrimaryKeyConstraint("token_hash"),
    )
    op.create_table(
        "vehicles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("brand", sa.String(length=100), nullable=False),
        sa.Column("model", sa.String(length=100), nullable=False),
        sa.Column("plate", sa.String(length=20), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_vehicles_user"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("id", "user_id", name="uq_vehicles_id_user"),
        sa.UniqueConstraint("user_id", "plate", name="uq_vehicles_user_plate"),
    )

    op.add_column("charges", sa.Column("user_id", sa.Integer(), nullable=True))
    op.add_column("charges", sa.Column("vehicle_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_charges_user", "charges", "users", ["user_id"], ["id"])
    op.create_foreign_key(
        "fk_charges_vehicle_of_user",
        "charges",
        "vehicles",
        ["vehicle_id", "user_id"],
        ["id", "user_id"],
    )
    op.drop_index("ix_charges_date", table_name="charges")
    op.create_index("ix_charges_user_date", "charges", ["user_id", "date"])

    op.add_column("ceme_budgets", sa.Column("user_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_ceme_budgets_user", "ceme_budgets", "users", ["user_id"], ["id"])
    op.drop_constraint("uq_ceme_budgets_card_month", "ceme_budgets", type_="unique")
    op.create_unique_constraint(
        "uq_ceme_budgets_user_card_month", "ceme_budgets", ["user_id", "ceme_card", "start_month"]
    )


def downgrade() -> None:
    # Fails if two users have a budget for the same card and month.
    op.drop_constraint("uq_ceme_budgets_user_card_month", "ceme_budgets", type_="unique")
    op.create_unique_constraint(
        "uq_ceme_budgets_card_month", "ceme_budgets", ["ceme_card", "start_month"]
    )
    op.drop_constraint("fk_ceme_budgets_user", "ceme_budgets", type_="foreignkey")
    op.drop_column("ceme_budgets", "user_id")

    op.drop_index("ix_charges_user_date", table_name="charges")
    op.create_index("ix_charges_date", "charges", ["date"])
    op.drop_constraint("fk_charges_vehicle_of_user", "charges", type_="foreignkey")
    op.drop_constraint("fk_charges_user", "charges", type_="foreignkey")
    op.drop_column("charges", "vehicle_id")
    op.drop_column("charges", "user_id")

    op.drop_table("vehicles")
    op.drop_table("user_sessions")
    op.drop_table("users")
