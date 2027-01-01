import os,sys; sys.path.insert(0,'backend/agent'); from dotenv import load_dotenv; load_dotenv('.env',override=True); k=os.getenv('GEMINI_API_KEY',''); print('MODEL:',repr(os.getenv('GEMINI_MODEL')),'PREFIX:',repr(k[:6]),'LEN:',len(k))
from ai import create_research_plan, WorkflowOptions
from ai import create_research_plan, WorkflowOptions
except Exception as e: print('ERR:', type(e).__name__, e, 'CAUSE:', repr(getattr(e,'cause',None)))
