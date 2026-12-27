"""add charge comments"""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("charges", sa.Column("comments", sa.String(length=1000), nullable=True))


def downgrade() -> None:
    op.drop_column("charges", "comments")
