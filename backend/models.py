from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Tab(Base):
    __tablename__ = "tabs"

    id = Column(Integer, primary_key=True, index=True)
    tab_id = Column(String, unique=True, index=True)
    url = Column(String, index=True)
    title = Column(String)
    reason = Column(Text)
    opened_at = Column(DateTime, default=datetime.utcnow)
    remind_at = Column(DateTime, nullable=True)
    status = Column(String, default='active', index=True)  # active, archived, snoozed
    closed_at = Column(DateTime, nullable=True)
    domain = Column(String, index=True)
    tags = Column(String, nullable=True)  # JSON array

    def to_dict(self):
        return {
            'id': self.id,
            'tab_id': self.tab_id,
            'url': self.url,
            'title': self.title,
            'reason': self.reason,
            'opened_at': self.opened_at.isoformat() + 'Z' if self.opened_at else None,
            'remind_at': self.remind_at.isoformat() + 'Z' if self.remind_at else None,
            'status': self.status,
            'closed_at': self.closed_at.isoformat() + 'Z' if self.closed_at else None,
            'domain': self.domain,
            'tags': self.tags
        }
